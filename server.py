#!/usr/bin/env python3
"""Kitaphana web server (Python 3.9+, standard library only).

Serves the web app and proxies the AI chat so API keys never reach the browser.

  python3 server.py                 # this computer only: http://localhost:8000
  python3 server.py --lan           # also phones/tablets on the same Wi-Fi
  PORT=9000 python3 server.py --lan

Keys are read from environment variables or a .env file next to this script:
  GEMINI_API_KEY, GEMINI_API_KEY_BACK_UP, QAMAR_API_KEY, GEMINI_MODEL (optional)
"""
import json
import os
import socket
import ssl
import sys
import urllib.error
import urllib.request
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent

# Only these files/folders are public. Everything else (android-src, server/, .env, …) is not served.
PUBLIC_FILES = {"index.html", "manifest.webmanifest", "sw.js"}
PUBLIC_DIRS = {"css", "js", "assets", "data"}

QAMAR_URL = "http://api.qamar.asia:7777/v1/chat/completions"
QAMAR_MODEL = "Qamar2"
MAX_TOKENS = 500
TEMPERATURE = 0.7
MAX_BODY = 256 * 1024


def load_env() -> None:
    env = ROOT / ".env"
    if not env.exists():
        return
    for line in env.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def system_prompt() -> str:
    return (ROOT / "server" / "system-prompt.txt").read_text(encoding="utf-8").strip()


def make_ssl_context() -> ssl.SSLContext:
    """Default TLS context. The python.org macOS installer ships without root
    certificates, so fall back to the operating system's CA bundle if needed."""
    ctx = ssl.create_default_context()
    if ctx.cert_store_stats().get("x509_ca", 0) == 0:
        for bundle in ("/etc/ssl/cert.pem", "/etc/ssl/certs/ca-certificates.crt", "/etc/pki/tls/certs/ca-bundle.crt"):
            if os.path.exists(bundle):
                ctx.load_verify_locations(cafile=bundle)
                break
    return ctx


SSL_CONTEXT = make_ssl_context()


def post_json(url: str, body: dict, headers: dict, timeout: int = 30) -> dict:
    req = urllib.request.Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json", **headers},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout, context=SSL_CONTEXT) as res:
        return json.loads(res.read().decode("utf-8"))


def ask_gemini(messages: list) -> str:
    model = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash-lite")
    keys = [k for k in (os.environ.get("GEMINI_API_KEY"), os.environ.get("GEMINI_API_KEY_BACK_UP")) if k]
    body = {
        "systemInstruction": {"parts": [{"text": system_prompt()}]},
        "contents": [
            {"role": "user" if m["role"] == "user" else "model", "parts": [{"text": m["content"]}]}
            for m in messages
        ],
        "generationConfig": {"maxOutputTokens": MAX_TOKENS, "temperature": TEMPERATURE},
    }
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    last_error = None
    for key in keys:  # fall back to the backup key if the first one fails
        try:
            data = post_json(url, body, {"x-goog-api-key": key})
            parts = (data.get("candidates") or [{}])[0].get("content", {}).get("parts", [])
            return "".join(p.get("text", "") for p in parts)
        except Exception as e:  # noqa: BLE001 - report the last failure
            last_error = e
    raise RuntimeError(f"Gemini request failed: {last_error}")


def ask_qamar(messages: list) -> str:
    body = {
        "model": QAMAR_MODEL,
        "messages": [{"role": "system", "content": system_prompt()}] + messages,
        "max_tokens": MAX_TOKENS,
        "temperature": TEMPERATURE,
        "stream": False,
    }
    data = post_json(QAMAR_URL, body, {"Authorization": f"Bearer {os.environ['QAMAR_API_KEY']}"})
    return data["choices"][0]["message"]["content"].strip()


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".webmanifest": "application/manifest+json",
        ".txt": "text/plain; charset=utf-8",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    # ---- static files ----
    def _is_public(self) -> bool:
        path = self.path.split("?", 1)[0].split("#", 1)[0]
        parts = [p for p in path.split("/") if p]
        if not parts:
            return True  # "/" -> index.html
        if any(p.startswith(".") or p == ".." for p in parts):
            return False
        return (len(parts) == 1 and parts[0] in PUBLIC_FILES) or parts[0] in PUBLIC_DIRS

    def do_GET(self):
        if not self._is_public():
            self.send_error(HTTPStatus.NOT_FOUND)
            return
        super().do_GET()

    def do_HEAD(self):
        if not self._is_public():
            self.send_error(HTTPStatus.NOT_FOUND)
            return
        super().do_HEAD()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    # ---- AI proxy ----
    def do_POST(self):
        if self.path.split("?", 1)[0] != "/api/chat":
            self.send_error(HTTPStatus.NOT_FOUND)
            return
        try:
            length = int(self.headers.get("Content-Length", 0))
            if length <= 0 or length > MAX_BODY:
                return self._json(HTTPStatus.BAD_REQUEST, {"error": "Bad request size"})
            payload = json.loads(self.rfile.read(length))
            model = payload.get("model")
            messages = [
                {"role": "user" if m.get("role") == "user" else "assistant", "content": str(m.get("content", ""))[:8000]}
                for m in payload.get("messages", [])[-20:]
            ]
            if not messages:
                return self._json(HTTPStatus.BAD_REQUEST, {"error": "No messages"})

            if model == "qamar":
                if not os.environ.get("QAMAR_API_KEY"):
                    return self._json(HTTPStatus.SERVICE_UNAVAILABLE, {"error": "QAMAR_API_KEY is not set"})
                text = ask_qamar(messages)
            else:
                if not (os.environ.get("GEMINI_API_KEY") or os.environ.get("GEMINI_API_KEY_BACK_UP")):
                    return self._json(HTTPStatus.SERVICE_UNAVAILABLE, {"error": "GEMINI_API_KEY is not set"})
                text = ask_gemini(messages)
            self._json(HTTPStatus.OK, {"text": text})
        except (urllib.error.URLError, RuntimeError, KeyError, ValueError, TimeoutError) as e:
            self.log_error("AI request failed: %s", e)
            self._json(HTTPStatus.BAD_GATEWAY, {"error": "AI request failed"})

    def _json(self, status, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


class Server(ThreadingHTTPServer):
    daemon_threads = True

    def handle_error(self, request, client_address):
        # A phone that scrolls away or switches page stops downloading mid-file.
        # That is normal, so don't print a traceback for it.
        if isinstance(sys.exc_info()[1], (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, TimeoutError)):
            return
        super().handle_error(request, client_address)


def lan_address() -> str:
    """This computer's address on the local network (no traffic is actually sent)."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


def main() -> int:
    load_env()
    lan = "--lan" in sys.argv[1:]
    host = os.environ.get("HOST", "0.0.0.0" if lan else "127.0.0.1")
    port = int(os.environ.get("PORT", "8000"))
    try:
        server = Server((host, port), Handler)
    except OSError as e:
        if e.errno in (48, 98):  # macOS / Linux: address already in use
            print(f"Port {port} is already in use - Kitaphana (or another program) is probably already running.")
            print(f"Stop it first, or use another port:  PORT={port + 1} python3 server.py{' --lan' if lan else ''}")
            return 1
        raise
    ai = [name for name, var in (("Gemini", "GEMINI_API_KEY"), ("Qamar", "QAMAR_API_KEY")) if os.environ.get(var)]
    print(f"Kitaphana running  (AI keys: {', '.join(ai) or 'none – see .env.example'})")
    print(f"  On this computer:  http://localhost:{port}")
    if host in ("0.0.0.0", ""):
        print(f"  On your phone:     http://{lan_address()}:{port}   (same Wi-Fi network)")
    sys.stdout.flush()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    return 0


if __name__ == "__main__":
    sys.exit(main())
