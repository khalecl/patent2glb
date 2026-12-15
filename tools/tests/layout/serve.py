import http.server
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s,p):
        p=p.split('?')[0]
        return '/home/claude'+(p.replace('/nm/','/nm/node_modules/',1) if p.startswith('/nm/') else p)
    def log_message(s,*a):pass
    def end_headers(s):
        s.send_header('Cache-Control','no-store');super().end_headers()
http.server.ThreadingHTTPServer(('',8766),H).serve_forever()
