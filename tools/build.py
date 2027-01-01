"""Assemble a self-contained offline edition. Run with --compile to refresh Blood."""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile

if __package__:
    from .bounded import FLAGS, run_blood
else:
    from bounded import FLAGS, run_blood

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'web'
BINARY = WEB / 'nile.wasm'
OUTPUT = ROOT / 'index.html'
VERSION = '0.0.30'


def sources():
    return {p.name: p.read_bytes() for p in sorted((ROOT / 'blood').glob('*.blood'))}


def compile_module(snapshot):
    def blood(step):
        output = run_blood(step, cwd=project)
        print(output, end='')
        return output

    with tempfile.TemporaryDirectory() as td:
        project = Path(td) / 'nile'
        project.mkdir()
        for name, content in snapshot.items():
            (project / name).write_bytes(content)
        if not re.search(r'\bblood ' + re.escape(VERSION) + r'(?:\s|$)', blood('version')):
            raise SystemExit('Expected Blood ' + VERSION)
        for command in ['check','lint','test']:
            blood(command)
        blood('build')
        result = project / 'nile.wasm'
        if result.stat().st_size > 65536:
            raise SystemExit('Unexpected module size')
        return result.read_bytes()


def read(path):
    return (ROOT / path).read_text(encoding='utf8')


def bundle(data):
    # Only local named imports and named declarations occur in the bundled modules.
    parts = []
    for name in ['navigation','field','routes','simulation','polis','campaign','game']:
        source = read('web/' + name + '.mjs')
        parts.append('\n'.join(line.removeprefix('export ') for line in source.splitlines()
                               if not line.startswith('import ')))
    script = '\n'.join(parts)
    if '</script' in script.lower():
        raise ValueError('script tag in source')
    template = read('web/page.html')
    import html
    for token, value in {
        'STYLE':read('web/style.css'), 'MAP':read('web/river.svg'),
        'SYMBOLS':read('web/cartography.svg'),
        'TOWN':read('web/polis.svg'),
        'REGION':read('web/partition.svg'),
        'MODULE':base64.b64encode(data).decode('ascii'), 'SCRIPT':script,
        'CREDITS':html.escape('\n'.join(read(p) for p in ('NOTICE','LICENSE','docs/Blood-LICENSE'))),
    }.items():
        marker = '<!--' + token + '-->'
        if template.count(marker) != 1:
            raise ValueError(marker)
        template = template.replace(marker,value)
    return template.encode('utf8')


def receipt(data, snapshot):
    hashes = {'blood/' + name: hashlib.sha256(content).hexdigest()
              for name, content in snapshot.items()}
    hashes['web/nile.wasm'] = hashlib.sha256(data).hexdigest()
    return (json.dumps(dict(blood=VERSION,flags=FLAGS,sha256=hashes),indent=2)+'\n').encode()


def publish(outputs, validate):
    # Keep the previous generation until the last source check succeeds.
    with tempfile.TemporaryDirectory(dir=ROOT) as stage:
        directory = Path(stage)
        backups = {}
        for path, payload in outputs.items():
            (directory / path.name).write_bytes(payload)
            if path.exists():
                backups[path] = directory / (path.name + '.old')
                backups[path].write_bytes(path.read_bytes())
        changed = []
        try:
            validate()
            for path in outputs:
                changed.append(path)
                (directory / path.name).replace(path)
            validate()
        except BaseException:
            for path in reversed(changed):
                if path in backups:
                    backups[path].replace(path)
                else:
                    path.unlink(missing_ok=True)
            raise


def build(args):
    snapshot = sources()
    data = compile_module(snapshot) if args.compile else BINARY.read_bytes()
    record = WEB / 'build.json'
    if not args.compile and receipt(data, snapshot) != record.read_bytes():
        raise SystemExit('Blood sources or module changed. Run with --compile.')
    outputs = {BINARY:data, record:receipt(data, snapshot), OUTPUT:bundle(data)}

    def validate():
        if snapshot != sources() or outputs[OUTPUT] != bundle(data):
            raise SystemExit('Sources changed during the build. Retry.')
        if not args.compile and (data != BINARY.read_bytes() or outputs[record] != record.read_bytes()):
            raise SystemExit('Module or receipt changed during the build. Retry.')

    if args.check:
        for path, payload in outputs.items():
            if path.read_bytes() != payload:
                raise SystemExit('Out of date: ' + path.name)
        validate()
    else:
        publish(outputs if args.compile else {OUTPUT:outputs[OUTPUT]}, validate)
    for path, payload in outputs.items():
        print(hashlib.sha256(payload).hexdigest(), path.name)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--compile', action='store_true', help='Rebuild with Blood 0.0.30')
    parser.add_argument('--check', action='store_true', help='Compare without writing')
    args = parser.parse_args()
    if os.name == 'posix':
        import fcntl
        descriptor = os.open(ROOT, os.O_RDONLY)
        try:
            fcntl.flock(descriptor, fcntl.LOCK_SH if args.check else fcntl.LOCK_EX)
            build(args)
        finally:
            os.close(descriptor)
    else:
        build(args)
