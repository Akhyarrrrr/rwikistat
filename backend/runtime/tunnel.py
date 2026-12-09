import os
import select
import socket

with socket.create_connection(("127.0.0.1", 3838), timeout=5) as remote:
    remote.settimeout(None)
    while True:
        for source in select.select([0, remote], [], [])[0]:
            data = os.read(source if source == 0 else source.fileno(), 65536)
            if not data:
                raise SystemExit(0)
            if source == 0:
                remote.sendall(data)
            else:
                view = memoryview(data)
                while view:
                    view = view[os.write(1, view):]
