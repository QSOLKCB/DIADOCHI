"""Assemble a self-contained offline edition. Run with --compile to refresh Blood."""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import tempfile

from bounded import capture

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'web'
BINARY = WEB / 'nile.wasm'
OUTPUT = ROOT / 'index.html'
FLAGS = ['build', '--offline', '--release', '--opt', '3', '--lto','full',
         '--target','wasm32-unknown','--emit','cdylib']
VERSION = '0.0.30'


def compile_module():
    env = dict(os.environ, BLOOD_TOOLCHAIN='local', BLOOD_THREADS='1', BLOOD_JOBS='1')
    def blood(*args):
        out, err, _ = capture(['blood', *args], cwd=project, env=env, timeout=150)
        print(out + err, end='')
        return out + err
    with tempfile.TemporaryDirectory() as td:
        project = Path(td) / 'nile'
        project.mkdir()
        for file in (ROOT / 'blood').glob('*.blood'):
            shutil.copyfile(file, project / file.name)
        if not re.search(r'\bblood ' + re.escape(VERSION) + r'(?:\s|$)', blood('--version')):
            raise SystemExit('Expected Blood ' + VERSION)
        for command in ['check','lint','test']:
            blood(command)
        blood(*FLAGS, '-o', 'nile.wasm')
        result = project / 'nile.wasm'
        if result.stat().st_size > 65536:
            raise SystemExit('Unexpected module size')
        return result.read_bytes()


def read(path):
    return (ROOT / path).read_text(encoding='utf8')


def bundle(data):
    # Only local named imports and named declarations occur in these five modules.
    parts = []
    for name in ['navigation','field','routes','simulation','game']:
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
        'MODULE':base64.b64encode(data).decode('ascii'), 'SCRIPT':script,
        'CREDITS':html.escape('\n'.join(read(p) for p in ('NOTICE','LICENSE','docs/Blood-LICENSE'))),
    }.items():
        marker = '<!--' + token + '-->'
        if template.count(marker) != 1:
            raise ValueError(marker)
        template = template.replace(marker,value)
    return template.encode('utf8')


def receipt(data):
    files = sorted((ROOT / 'blood').glob('*.blood'))
    hashes = {p.relative_to(ROOT).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest() for p in files}
    hashes['web/nile.wasm'] = hashlib.sha256(data).hexdigest()
    return (json.dumps(dict(blood=VERSION,flags=FLAGS,sha256=hashes),indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--compile', action='store_true', help='Rebuild with Blood 0.0.30')
    parser.add_argument('--check', action='store_true', help='Compare without writing')
    args = parser.parse_args()
    data = compile_module() if args.compile else BINARY.read_bytes()
    record = WEB / 'build.json'
    if not args.compile and receipt(data) != record.read_bytes():
        raise SystemExit('Blood sources or module changed. Run with --compile.')
    outputs = {BINARY:data, record:receipt(data), OUTPUT:bundle(data)}
    for path, payload in outputs.items():
        if args.check:
            if path.read_bytes() != payload:
                raise SystemExit('Out of date: ' + path.name)
        elif path == OUTPUT or args.compile:
            path.write_bytes(payload)
        print(hashlib.sha256(payload).hexdigest(), path.name)
