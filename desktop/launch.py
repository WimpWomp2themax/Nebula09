#!/usr/bin/env python3
"""NEBULA 09 — local launcher for the installed app.

Serves the built game from this directory and opens the default browser.
Run `nebula09` plus `--lan` to make it reachable from other devices.
"""

from __future__ import annotations

import argparse
import http.server
import mimetypes
import os
import shutil
import signal
import socket
import socketserver
import subprocess
import sys
from urllib.parse import unquote, urlparse

APP_ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(APP_ROOT, "dist")

# Stamped by desktop/build-deb.mjs. The placeholders are what you get when
# running this file straight from a source checkout.
VERSION = "__NEBULA_VERSION__"
REPO = "__NEBULA_REPO__"


def current_version() -> str:
    if VERSION.startswith("__"):
        return "dev"
    return VERSION


def version_tuple(value: str) -> tuple[int, ...]:
    parts = []
    for chunk in str(value).lstrip("vV").split("."):
        digits = "".join(character for character in chunk if character.isdigit())
        parts.append(int(digits) if digits else 0)
    return tuple(parts)


def newer_version(remote: str, local: str) -> bool:
    return version_tuple(remote) > version_tuple(local)

EXTRA_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
    ".map": "application/json; charset=utf-8",
}

BANNER = r"""
  ███╗   ██╗███████╗██████╗ ██╗   ██╗██╗      █████╗    ██████╗  █████╗
  ████╗  ██║██╔════╝██╔══██╗██║   ██║██║     ██╔══██╗  ██╔═████╗██╔══██╗
  ██╔██╗ ██║█████╗  ██████╔╝██║   ██║██║     ███████║  ██║██╔██║╚██████║
  ██║╚██╗██║██╔══╝  ██╔══██╗██║   ██║██║     ██╔══██║  ████╔╝██║ ╚═══██║
  ██║ ╚████║███████╗██████╔╝╚██████╔╝███████╗██║  ██║  ╚██████╔╝ █████╔╝
  ╚═╝  ╚═══╝╚══════╝╚═════╝  ╚═════╝ ╚══════╝╚═╝  ╚═╝   ╚═════╝  ╚════╝
"""


class Handler(http.server.BaseHTTPRequestHandler):
    server_version = f"NEBULA09/{current_version()}"

    def log_message(self, fmt, *args):  # keep the terminal calm
        if os.environ.get("NEBULA09_VERBOSE"):
            super().log_message(fmt, *args)

    def do_GET(self):
        self._serve(head_only=False)

    def do_HEAD(self):
        self._serve(head_only=True)

    def _serve(self, head_only: bool) -> None:
        pathname = unquote(urlparse(self.path).path)

        if pathname.endswith("/"):
            pathname += "index.html"

        target = os.path.join(DIST, pathname.lstrip("/"))
        target = os.path.normpath(target)

        if os.path.commonpath([DIST, target]) != DIST:
            self.send_error(403, "Forbidden")
            return

        # Unknown client-side routes fall back to the game itself.
        if not os.path.isfile(target) and "." not in os.path.basename(pathname):
            target = os.path.join(DIST, "index.html")

        if not os.path.isfile(target):
            self.send_error(404, "Not found")
            return

        try:
            with open(target, "rb") as handle:
                body = handle.read()
        except OSError:
            self.send_error(404, "Not found")
            return

        extension = os.path.splitext(target)[1].lower()
        content_type = EXTRA_TYPES.get(extension) or mimetypes.guess_type(target)[0]
        content_type = content_type or "application/octet-stream"

        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header(
            "Cache-Control",
            "public, max-age=31536000, immutable"
            if pathname.startswith("/assets/")
            else "no-cache",
        )
        self.end_headers()
        if not head_only:
            self.wfile.write(body)


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def local_addresses() -> list[str]:
    addresses = []
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            address = info[4][0]
            if not address.startswith("127.") and address not in addresses:
                addresses.append(address)
    except OSError:
        pass
    return addresses


def open_browser(url: str) -> None:
    for command in (["xdg-open", url], ["gio", "open", url], ["sensible-browser", url]):
        if shutil.which(command[0]):
            try:
                subprocess.Popen(
                    command,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    start_new_session=True,
                )
                return
            except OSError:
                continue

    # Last resort: Python's own browser helper.
    try:
        import webbrowser

        webbrowser.open(url)
    except Exception:
        pass


def check_for_updates() -> None:
    """Ask GitHub for the latest release in the background. Silent when offline."""
    if not REPO or REPO.startswith("__") or os.environ.get("NEBULA09_NO_UPDATE_CHECK"):
        return

    def worker() -> None:
        try:
            import json
            import urllib.request

            request = urllib.request.Request(
                f"https://api.github.com/repos/{REPO}/releases/latest",
                headers={
                    "User-Agent": f"NEBULA09/{current_version()}",
                    "Accept": "application/vnd.github+json",
                },
            )
            with urllib.request.urlopen(request, timeout=5) as response:
                release = json.load(response)

            latest = str(release.get("tag_name", "")).lstrip("vV")
            if not latest or not newer_version(latest, current_version()):
                return

            url = release.get("html_url") or f"https://github.com/{REPO}/releases/latest"
            print()
            print(f"  ✦ Update available: v{latest}   (you have v{current_version()})")
            print(f"    {url}")
            print()
        except Exception:
            pass

    try:
        import threading

        threading.Thread(target=worker, daemon=True).start()
    except Exception:
        pass


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(line_buffering=True)

    parser = argparse.ArgumentParser(prog="nebula09", description="An interactive galaxy you can poke.")
    parser.add_argument("--lan", action="store_true", help="let other devices on your Wi-Fi connect")
    parser.add_argument("--port", type=int, default=4173, help="port to serve on (default: 4173)")
    parser.add_argument("--no-browser", action="store_true", help="do not open a browser automatically")
    parser.add_argument("--version", action="version", version=f"NEBULA 09 {current_version()}")
    args = parser.parse_args()

    if not os.path.isfile(os.path.join(DIST, "index.html")):
        print("NEBULA 09: the game files are missing from", DIST, file=sys.stderr)
        return 1

    host = "0.0.0.0" if args.lan else "127.0.0.1"
    server = None
    chosen_port = args.port

    for offset in range(21):
        try:
            server = Server((host, args.port + offset), Handler)
            chosen_port = args.port + offset
            break
        except OSError:
            continue

    if server is None:
        print("NEBULA 09: could not find a free port.", file=sys.stderr)
        return 1

    url = f"http://localhost:{chosen_port}"

    print(BANNER)
    print("  An interactive galaxy you can poke.")
    print(f"  v{current_version()}")
    print()
    print(f"  Opening {url}")

    if args.lan:
        for address in local_addresses():
            print(f"  On your network: http://{address}:{chosen_port}")

    print()
    print("  Keep this window open while you play.")
    print("  Press Ctrl+C to stop NEBULA 09.")
    print()

    def stop(*_signals):
        raise KeyboardInterrupt

    signal.signal(signal.SIGTERM, stop)

    check_for_updates()

    if not args.no_browser:
        open_browser(url)

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n  NEBULA 09 stopped.")
    finally:
        server.server_close()

    return 0


if __name__ == "__main__":
    sys.exit(main())
