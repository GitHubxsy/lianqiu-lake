"""Serve the parkour edition on loopback only."""
import sys
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from build import build, game

if __name__ == '__main__':
    build()
    handler = partial(SimpleHTTPRequestHandler, directory=str(game / 'dist'))
    with ThreadingHTTPServer(('127.0.0.1', 8765), handler) as server:
        url = 'http://127.0.0.1:8765/'
        print(url, flush=True)
        if '--no-open' not in sys.argv:
            webbrowser.open(url)
        server.serve_forever()
