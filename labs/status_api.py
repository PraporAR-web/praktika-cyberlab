"""Учебный API для PRAKTIKA. Слушает только 127.0.0.1; реальные данные не использует."""
import argparse
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit


def make_handler(scenario):
    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            path = urlsplit(self.path).path
            if path == "/health":
                code, payload = 200, {"status": "online"}
            elif path == "/report" and scenario == "report-down":
                code, payload = 503, {"error": "synthetic dependency unavailable"}
            elif path == "/report":
                code, payload = 200, {"service": "practice", "events": {"ok": 4, "warn": 1}}
            else:
                code, payload = 404, {"error": "route not found"}
            body = json.dumps(payload).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
    return Handler


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--scenario", choices=("normal", "report-down"), default="normal")
    args = parser.parse_args()
    if not 0 <= args.port <= 65535:
        parser.error("port must be between 0 and 65535")
    with ThreadingHTTPServer(("127.0.0.1", args.port), make_handler(args.scenario)) as httpd:
        print(f"Учебный сервис: http://127.0.0.1:{httpd.server_port} ({args.scenario})", flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
