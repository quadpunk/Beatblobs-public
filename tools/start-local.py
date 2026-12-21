#!/usr/bin/env python3
"""Start Beat Blobs on a loopback-only static server. Standard Python 3."""
import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

here = Path(__file__).resolve().parent
# This script is copied unchanged from tools/ into the standalone web package.
root = here if (here / 'index.html').is_file() else here.parent / 'app/src/main/assets/www'

class GameHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
        '.js': 'application/javascript', '.mjs': 'application/javascript',
        '.json': 'application/json', '.webmanifest': 'application/manifest+json',
        '.wasm': 'application/wasm', '.woff2': 'font/woff2',
    }

    def end_headers(self):
        # Local dev/test builds are read directly from disk, including MP3s.
        self.send_header('Cache-Control', 'no-store, max-age=0')
        super().end_headers()

    def send_head(self):
        # SimpleHTTPRequestHandler otherwise permits a conditional 304.
        if 'If-Modified-Since' in self.headers:
            del self.headers['If-Modified-Since']
        return super().send_head()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8000)
    parser.add_argument('--no-browser', action='store_true')
    parser.add_argument('--host', choices=['localhost','127.0.0.1'], default='localhost',
                        help='URL host; reuse the previous host and port to keep the same browser storage')
    args = parser.parse_args()
    demo_keys = ('glory-days','flying-temple','vessels-of-eternity','starting-over','ciptuned-rock','7daysofvgm-cosmic-combatants')
    crowd_keys = ('load-cheering','load-clapping','fail-boo','fail-clapping','fail-disapproval','success-applause','success-claps','menu-ambience')
    mandatory = ['index.html','music/FutureAmbient_3.mp3']
    mandatory += [f'demos/{key}{suffix}' for key in demo_keys for suffix in ('.mp3','-analysis.json')]
    mandatory += [f'music/crowd/{key}.mp3' for key in crowd_keys]
    missing = [name for name in mandatory if not (root/name).is_file() or (root/name).stat().st_size == 0]
    if missing:
        parser.exit(1, 'Missing game files; extract the whole ZIP first:\n' + '\n'.join(missing) + '\n')
    try:
        # Never expose a player's local server to the LAN by default.
        server = ThreadingHTTPServer(('127.0.0.1', args.port), functools.partial(GameHandler, directory=str(root)))
    except OSError as err:
        parser.exit(1, f'Port {args.port} could not be opened: {err}\n'
                    'Close the old local server first, or choose --port 8001 (different browser storage).\n')
    url = f'http://{args.host}:{server.server_port}/'
    print(f'Beat Blobs: {url}\nServing: {root}\nStop with Ctrl+C. Keep this window open.', flush=True)
    if not args.no_browser:
        try:
            webbrowser.open(url)
        except Exception:
            pass
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

if __name__ == '__main__':
    main()
