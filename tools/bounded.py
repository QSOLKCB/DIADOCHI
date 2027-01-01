"""Small bounded pipes for tools. Never collect or decode the rest on overflow."""
import os,selectors,subprocess as sp,time
def capture(args,*,cwd=None,env=None,timeout=40,limit=262144,allow_failure=False):
    start=time.monotonic()
    with sp.Popen(args,stdin=sp.DEVNULL,stdout=sp.PIPE,stderr=sp.PIPE,cwd=cwd,env=env) as p, selectors.DefaultSelector() as sel:
        chunks=[bytearray(),bytearray()]
        for i,pipe in enumerate((p.stdout,p.stderr)):sel.register(pipe,selectors.EVENT_READ,i)
        try:
            while sel.get_map():
                left=timeout-(time.monotonic()-start)
                if left<=0:raise TimeoutError(args[0])
                for event,_ in sel.select(left):
                    x=os.read(event.fd,16384)
                    if not x:sel.unregister(event.fd);continue
                    if len(chunks[event.data])+len(x)>limit:raise ValueError('tool pipe exceeded byte ceiling')
                    chunks[event.data].extend(x)
            rc=p.wait(timeout=max(.01,timeout-(time.monotonic()-start)))
        finally:
            if p.poll() is None:
                p.terminate()
                try:p.wait(timeout=.5)
                except sp.TimeoutExpired:p.kill();p.wait(timeout=1)
        out,err=(x.decode(errors='replace') for x in chunks)
        if rc and not allow_failure:raise RuntimeError((args[0],rc,(err or out)[:1500]))
        return out,err,rc
