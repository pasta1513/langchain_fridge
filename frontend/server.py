"""
냉장고 비서 프론트엔드 개발 서버 (Python 표준 라이브러리만 사용)

- 정적 파일(index.html, css, js)을 제공한다.
- /api/* 요청을 FastAPI 백엔드(http://127.0.0.1:1218)로 그대로 전달한다.

같은 출처(origin)에서 프록시로 전달하므로 백엔드 주소·CORS 설정과 상관없이 연동된다.
(백엔드는 127.0.0.1:5500 / localhost:5500 CORS도 허용한다)

실행:  python3 server.py            → http://127.0.0.1:5500
환경변수: PORT=5500  FRIDGE_API=http://127.0.0.1:1218
"""
import json
import os
import socket
import urllib.error
import urllib.request
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
BACKEND = os.environ.get('FRIDGE_API', 'http://127.0.0.1:1218').rstrip('/')
PORT = int(os.environ.get('PORT', '5500'))
TIMEOUT = 180  # AI 에이전트 응답은 오래 걸릴 수 있다


class Handler(SimpleHTTPRequestHandler):
    def _is_api(self):
        return self.path == '/api' or self.path.startswith('/api/')

    def _send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('X-Proxy-Error', '1')
        self.end_headers()
        self.wfile.write(body)

    def _proxy(self):
        target = BACKEND + (self.path[len('/api'):] or '/')
        length = int(self.headers.get('Content-Length') or 0)
        data = self.rfile.read(length) if length else None
        if data is None and self.command in ('POST', 'PUT'):
            data = b''

        req = urllib.request.Request(target, data=data, method=self.command)
        req.add_header('Accept', self.headers.get('Accept', '*/*'))
        if self.headers.get('Content-Type'):
            req.add_header('Content-Type', self.headers['Content-Type'])

        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
                status, headers, body = resp.status, resp.headers, resp.read()
        except urllib.error.HTTPError as e:
            status, headers, body = e.code, e.headers, e.read()
        except (socket.timeout, TimeoutError):
            return self._send_json(504, {'detail': '백엔드 응답 시간이 초과되었습니다.'})
        except urllib.error.URLError as e:
            if isinstance(e.reason, (socket.timeout, TimeoutError)):
                return self._send_json(504, {'detail': '백엔드 응답 시간이 초과되었습니다.'})
            return self._send_json(502, {'detail': f'백엔드({BACKEND})에 연결할 수 없습니다.'})

        self.send_response(status)
        self.send_header('Content-Type', headers.get('Content-Type', 'text/plain; charset=utf-8'))
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self._is_api():
            return self._proxy()
        return super().do_GET()

    def do_POST(self):
        return self._proxy() if self._is_api() else self.send_error(405)

    def do_PUT(self):
        return self._proxy() if self._is_api() else self.send_error(405)

    def do_DELETE(self):
        return self._proxy() if self._is_api() else self.send_error(405)

    def end_headers(self):
        if not self._is_api():
            self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, fmt, *args):
        if self._is_api():
            super().log_message(fmt, *args)


class Server(ThreadingHTTPServer):
    daemon_threads = True

    def server_bind(self):
        # HTTPServer.server_bind는 socket.getfqdn()을 호출하는데, 일부 macOS 네트워크 환경에서
        # 역방향 DNS 조회로 수십 초간 멈춘다. 이름 조회 없이 바인딩만 한다.
        import socketserver
        socketserver.TCPServer.server_bind(self)
        self.server_name, self.server_port = self.server_address[:2]


if __name__ == '__main__':
    server = Server(('127.0.0.1', PORT), partial(Handler, directory=ROOT))
    print(f'냉장고 비서 프론트: http://127.0.0.1:{PORT}  (API 프록시 → {BACKEND})')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
