"""Same-origin score receiver. Use a private data volume and an authenticated HTTPS reverse proxy."""
from argparse import ArgumentParser
from contextlib import closing
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import math
from pathlib import Path
import re
import sqlite3
from urllib.parse import urlsplit

LIMITS = (20, 20, 20, 30, 10, 30, 20, 20, 30)
ROOT = Path(__file__).resolve().parent
SCHEMA = """
CREATE TABLE IF NOT EXISTS scores (
  id TEXT PRIMARY KEY, run TEXT NOT NULL, surgery INTEGER NOT NULL,
  role INTEGER NOT NULL, stage INTEGER NOT NULL, points REAL NOT NULL,
  skipped INTEGER NOT NULL, finished_at TEXT NOT NULL,
  received_at TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(run, stage)
);
"""
INSERT = """INSERT INTO scores
   (id,run,surgery,role,stage,points,skipped,finished_at)
   VALUES (?,?,?,?,?,?,?,?)"""
SELECT = "SELECT id,run,surgery,role,stage,points,skipped,finished_at FROM scores WHERE id=?"
FIELDS = {'id','run','surgery','role','stage','points','skipped','finishedAt'}

def validate(v):
    if not isinstance(v, dict) or set(v) != FIELDS:
        raise ValueError()
    if any(not isinstance(v[k], str) or not re.fullmatch('[a-f0-9]{32}', v[k]) for k in ('id','run')):
        raise ValueError()
    if any(type(v[k]) is not int for k in ('surgery','role','stage')):
        raise ValueError()
    s, p = v['stage'], v['points']
    if v['surgery'] not in (0,1) or not 0 <= s < len(LIMITS) or v['role'] != int(s>=5):
        raise ValueError()
    if type(p) not in (float,int) or not 0 <= p <= LIMITS[s] or not math.isfinite(p):
        raise ValueError()
    if type(v['skipped']) is not bool or v['skipped'] and p != 0:
        raise ValueError()
    stamp = v['finishedAt']
    if not isinstance(stamp,str) or len(stamp)!=24 or not stamp.endswith('Z'):
        raise ValueError()
    datetime.strptime(stamp, '%Y-%m-%dT%H:%M:%S.%fZ')
    return v['id'], v['run'], v['surgery'], v['role'], s, p, int(v['skipped']), stamp

def save(path, row):
    with closing(sqlite3.connect(path,timeout=6)) as db, db:
        db.execute('BEGIN IMMEDIATE')
        existing = db.execute(SELECT, row[:1]).fetchone()
        if existing:
            if existing != row:
                raise sqlite3.IntegrityError('id conflict')
            return
        run = db.execute('SELECT surgery, role FROM scores WHERE run=? LIMIT 1', row[1:2]).fetchone()
        if run and run != row[2:4]:
            raise sqlite3.IntegrityError('route mismatch')
        db.execute(INSERT, row)

class App(SimpleHTTPRequestHandler):
    def __init__(self, request, address, server):
        super().__init__(request, address, server, directory=str(server.site))

    def send_head(self):
        name = urlsplit(self.path).path
        if name in ('/', '/index.html'):
            try:
                data = (self.server.site/'index.html').read_bytes()
            except FileNotFoundError:
                return self.send_error(404)
            tag = b'<script>window.HOSPITAL_RESULTS_URL="/api/results"</script>'
            data = data.replace(b'</head>',tag+b'</head>',1)
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.send_header('Content-Length',str(len(data)))
            self.send_header('Cache-Control','no-cache')
            self.end_headers()
            if self.command=='GET':
                self.wfile.write(data)
            return None
        if not re.fullmatch(r'/(?:data/[A-Za-z0-9_-]+\.bin|media/[A-Za-z0-9_-]+\.mp4)', name):
            return self.send_error(404)
        return super().send_head()

    def respond(self, status, obj):
        data = json.dumps(obj).encode()
        self.send_response(status)
        self.send_header('Content-Type','application/json')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path!='/api/results':
            return self.send_error(404)
        if self.headers.get_content_type()!='application/json':
            return self.respond(415,{'saved':False})
        if self.headers.get('Sec-Fetch-Site') in ('cross-site','same-site'):
            return self.respond(403,{'saved':False})
        try:
            size = int(self.headers.get('Content-Length','0'))
            if not 0<size<=2048:
                return self.respond(413,{'saved':False})
            row=validate(json.loads(self.rfile.read(size)))
            save(self.server.db_path,row)
        except (ValueError,TypeError,RecursionError):
            return self.respond(400,{'saved':False})
        except sqlite3.IntegrityError:
            return self.respond(409,{'saved':False})
        except sqlite3.Error:
            return self.respond(503,{'saved':False})
        self.respond(200,{'saved':True,'id':row[0]})

def report(db):
    sql = """SELECT run,surgery,role,COUNT(*),ROUND(SUM(points),2),SUM(skipped),MAX(received_at)
             FROM scores GROUP BY run,surgery,role ORDER BY MAX(received_at) DESC"""
    print('编号         术式       岗位     关数   得分   跳过  最近入库时间 UTC')
    for run,op,r,n,total,skipped,t in db.execute(sql):
        print(run[:10],('前列腺癌根治术','肾部分切除术')[op],('洗手','巡回')[r],str(n)+'/'+str(4 if r else 5),total,skipped,t)

if __name__=='__main__':
    args=ArgumentParser()
    args.add_argument('--bind',default='127.0.0.1')
    args.add_argument('--port',type=int,default=8080)
    args.add_argument('--site',type=Path,default=ROOT/'site')
    args.add_argument('--database',type=Path,default=ROOT/'private'/'scores.sqlite3')
    args.add_argument('--report',action='store_true')
    a=args.parse_args()
    if a.database.resolve().is_relative_to(a.site.resolve()):
        args.error('Keep the database outside the web root.')
    a.database.parent.mkdir(exist_ok=True,parents=True)
    with closing(sqlite3.connect(a.database)) as db:
        db.executescript(SCHEMA)
        if a.report:
            report(db)
            raise SystemExit(0)
    with ThreadingHTTPServer((a.bind,a.port),App) as srv:
        srv.site,srv.db_path=a.site.resolve(),a.database.resolve()
        print('Serving http://'+a.bind+':'+str(srv.server_port)+'/',flush=True)
        srv.serve_forever()
