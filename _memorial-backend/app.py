"""Small WSGI/SQLite service for the Naroditsky Memorial. Serve only on loopback."""
import datetime as dt
import hashlib
from functools import lru_cache
import hmac
import json
import os
import re
import secrets
import sqlite3
import time
from pathlib import Path
from urllib.parse import parse_qs

ROOT = Path(__file__).resolve().parent
DB = Path(os.environ.get("MEMORIAL_DB", "/var/lib/schaakkanaal-memorial/tributes.db"))
ORIGINS = {"https://schaakkanaal.nl", "https://www.schaakkanaal.nl"}
ADMIN_ORIGIN = "https://api.schaakkanaal.nl"
MAX_BODY = 8192
ID_RE = re.compile(r"[0-9a-f]{32}\Z")
TOKEN_RE = re.compile(r"[0-9a-f]{64}\Z")
LINK_RE = re.compile(r"(?:https?\s*[:：]|www\s*\.|mailto:|\b[\w.+-]+@[\w.-]+\.[a-z]{2,})", re.I)
SCHEMA = """
CREATE TABLE IF NOT EXISTS tributes (
 id TEXT PRIMARY KEY, token_hash TEXT UNIQUE, name TEXT NOT NULL, country TEXT NOT NULL,
 message TEXT NOT NULL, created INTEGER NOT NULL, edited INTEGER, hidden INTEGER NOT NULL DEFAULT 0,
 reviewed INTEGER NOT NULL DEFAULT 0, is_test INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS public_tributes ON tributes(is_test,hidden,created DESC,id DESC);
CREATE INDEX IF NOT EXISTS moderation_tributes ON tributes(is_test,reviewed,hidden,created DESC,id DESC);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY,value TEXT NOT NULL);
INSERT OR IGNORE INTO settings VALUES('enabled','1'),('founder_nl',''),('founder_en','');
"""
class HTTPError(Exception):
    def __init__(self,status,code): self.status,self.code=status,code

def connect():
    db=sqlite3.connect(DB,timeout=2.0)
    db.row_factory=sqlite3.Row
    db.execute("PRAGMA busy_timeout=2000")
    return db

def init():
    DB.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    with connect() as db:
        db.execute("PRAGMA journal_mode=WAL")
        db.executescript(SCHEMA)

def now(): return int(time.time())
def digest(token): return hashlib.sha256(token.encode("ascii")).hexdigest()
def fail(status,code): raise HTTPError(status,code)
def clean(value,maximum,required=False):
    if not isinstance(value,str): fail("400 Bad Request","invalid")
    value=value.strip().replace("\r\n","\n").replace("\r","\n")
    if len(value)>maximum or (required and not value) or any(ord(c)<32 and c not in "\n\t" for c in value) or LINK_RE.search(value):
        fail("400 Bad Request","invalid")
    return value
def fields(data):
    return clean(data.get("name",""),60),clean(data.get("country",""),60),clean(data.get("message",""),1000,True)
def token_value(value):
    if not isinstance(value,str) or not TOKEN_RE.fullmatch(value): fail("403 Forbidden","forbidden")
    return value
def body(env):
    if env.get("CONTENT_TYPE","").split(";")[0]!="application/json": fail("415 Unsupported Media Type","invalid")
    try: length=int(env.get("CONTENT_LENGTH") or "0")
    except ValueError: fail("400 Bad Request","invalid")
    if not 0<length<=MAX_BODY: fail("413 Payload Too Large","invalid")
    try: data=json.loads(env["wsgi.input"].read(length))
    except (ValueError,UnicodeDecodeError): fail("400 Bad Request","invalid")
    if not isinstance(data,dict): fail("400 Bad Request","invalid")
    return data
def public_row(row):
    return {k:row[k] for k in ("id","name","country","message","created","edited")}
def setting(db,key): return db.execute("SELECT value FROM settings WHERE key=?",(key,)).fetchone()[0]
def settings(db):
    return {"enabled":setting(db,"enabled")=="1","founder":{"nl":setting(db,"founder_nl"),"en":setting(db,"founder_en")}}
def cursor(q):
    before=q.get("before",[""])[0]
    if not before: return None
    parts=before.split(":")
    if len(parts)!=2 or not parts[0].isdigit() or len(parts[0])>12 or not ID_RE.fullmatch(parts[1]): fail("400 Bad Request","invalid")
    return (int(parts[0]),parts[1])
def list_rows(db,q,where,args,limit,admin=False):
    c=cursor(q)
    if c: where+=" AND (created < ? OR (created = ? AND id < ?))";args.extend([c[0],c[0],c[1]])
    rows=db.execute("SELECT * FROM tributes WHERE "+where+" ORDER BY created DESC,id DESC LIMIT ?",[*args,limit+1]).fetchall()
    result=[]
    for row in rows[:limit]:
        item=public_row(row)
        if admin: item.update({k:bool(row[k]) for k in ("hidden","reviewed","is_test")})
        result.append(item)
    return {"items":result,"next":f"{rows[limit-1]['created']}:{rows[limit-1]['id']}" if len(rows)>limit else None}
@lru_cache(maxsize=64)
def cached_public(before,bucket):
    with connect() as db:
        data=list_rows(db,{"before":[before]},"is_test=0 AND hidden=0",[],12)
        data.update(settings(db));return data
def owner(env,db,id):
    auth=env.get("HTTP_AUTHORIZATION","")
    token=token_value(auth[7:] if auth.startswith("Bearer ") else "")
    row=db.execute("SELECT * FROM tributes WHERE id=? AND is_test=0",(id,)).fetchone()
    if not row or not hmac.compare_digest(row["token_hash"] or "",digest(token)): fail("404 Not Found","not_found")
    return row
def respond(start,status,data,headers=(),html=False):
    raw=data.encode("utf-8") if html else json.dumps(data,ensure_ascii=False,separators=(",",":")).encode("utf-8")
    start(status,[("Content-Type","text/html; charset=utf-8" if html else "application/json; charset=utf-8"),("Content-Length",str(len(raw))),("X-Content-Type-Options","nosniff"),("Referrer-Policy","no-referrer"),("Cache-Control","no-store"),*headers])
    return [raw]
def app(env,start):
    path=env.get("PATH_INFO","");method=env.get("REQUEST_METHOD","GET");origin=env.get("HTTP_ORIGIN","")
    public=path.startswith("/memorial-api/")
    headers=[]
    if public and origin in ORIGINS:
        headers=[("Access-Control-Allow-Origin",origin),("Vary","Origin"),("Access-Control-Allow-Methods","GET,POST,PATCH,DELETE,OPTIONS"),("Access-Control-Allow-Headers","Content-Type,Authorization"),("Access-Control-Max-Age","600")]
    try:
        if public:
            if origin and origin not in ORIGINS: fail("403 Forbidden","forbidden")
            if method=="OPTIONS": return respond(start,"200 OK",{},headers)
            if method not in ("GET","POST","PATCH","DELETE"): fail("405 Method Not Allowed","invalid")
            if method!="GET" and origin not in ORIGINS: fail("403 Forbidden","forbidden")
        elif path.startswith("/memorial-admin/"):
            # Only the protected Nginx location may populate this header. Bind Gunicorn to loopback.
            if not env.get("HTTP_X_MEMORIAL_ADMIN"): fail("403 Forbidden","forbidden")
            if method!="GET" and origin!=ADMIN_ORIGIN: fail("403 Forbidden","forbidden")
        else: fail("404 Not Found","not_found")
        if path=="/memorial-api/health" and method=="GET": return respond(start,"200 OK",{"status":"ok"},headers)
        if path=="/memorial-admin/" and method=="GET":
            content=(ROOT/"admin.html").read_text(encoding="utf-8")
            return respond(start,"200 OK",content,[("X-Frame-Options","DENY"),("Content-Security-Policy","default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")],True)
        q=parse_qs(env.get("QUERY_STRING",""),max_num_fields=12)
        with connect() as db:
            if path=="/memorial-api/tributes":
                if method=="GET":
                    data=cached_public(q.get("before",[""])[0],now()//5)
                    return respond(start,"200 OK",data,headers)
                if method=="POST":
                    data=body(env)
                    if data.get("website"): fail("400 Bad Request","invalid")
                    name,country,message=fields(data);token=token_value(data.get("token"));hashed=digest(token)
                    db.execute("BEGIN IMMEDIATE")
                    old=db.execute("SELECT * FROM tributes WHERE token_hash=? AND is_test=0",(hashed,)).fetchone()
                    if old: return respond(start,"200 OK",public_row(old),headers)
                    if setting(db,"enabled")!="1": fail("503 Service Unavailable","closed")
                    id=secrets.token_hex(16)
                    db.execute("INSERT INTO tributes(id,token_hash,name,country,message,created) VALUES(?,?,?,?,?,?)",(id,hashed,name,country,message,now()))
                    row=db.execute("SELECT * FROM tributes WHERE id=?",(id,)).fetchone()
                    db.commit();cached_public.cache_clear()
                    return respond(start,"201 Created",public_row(row),headers)
            match=re.fullmatch(r"/memorial-api/tributes/([0-9a-f]{32})",path)
            if match:
                id=match.group(1)
                if method in ("PATCH","DELETE"): db.execute("BEGIN IMMEDIATE")
                row=owner(env,db,id)
                if method=="GET": return respond(start,"200 OK",{**public_row(row),"hidden":bool(row["hidden"])},headers)
                if method=="PATCH":
                    name,country,message=fields(body(env))
                    db.execute("UPDATE tributes SET name=?,country=?,message=?,edited=?,reviewed=0 WHERE id=?",(name,country,message,now(),id))
                    row=db.execute("SELECT * FROM tributes WHERE id=?",(id,)).fetchone();db.commit();cached_public.cache_clear()
                    return respond(start,"200 OK",public_row(row),headers)
                if method=="DELETE":
                    db.execute("DELETE FROM tributes WHERE id=?",(id,));db.commit();cached_public.cache_clear()
                    return respond(start,"200 OK",{"ok":True},headers)
            if path=="/memorial-admin/api/preview" and method=="GET":
                data=list_rows(db,q,"is_test=1 AND hidden=0",[],12)
                data.update(settings(db))
                data["enabled"]=False
                data["preview"]=True
                data["founder"]["nl"]=data["founder"]["nl"] or "Voorbeeld van het vastgezette openingsbericht. Dit is alleen zichtbaar in de privévoorvertoning."
                data["founder"]["en"]=data["founder"]["en"] or "Example of the pinned opening tribute. This is only visible in the private preview."
                return respond(start,"200 OK",data)
            if path=="/memorial-admin/api/list" and method=="GET":
                f=q.get("filter",["all"])[0]
                rules={"all":"is_test=0","new":"is_test=0 AND reviewed=0 AND hidden=0","reviewed":"is_test=0 AND reviewed=1 AND hidden=0","hidden":"is_test=0 AND hidden=1","test":"is_test=1"}
                if f not in rules: fail("400 Bad Request","invalid")
                data=list_rows(db,q,rules[f],[],30,True);data.update(settings(db))
                data["counts"]={k:db.execute("SELECT count(*) FROM tributes WHERE "+v).fetchone()[0] for k,v in rules.items()}
                test_rules={"all":"is_test=1","new":"is_test=1 AND reviewed=0 AND hidden=0","reviewed":"is_test=1 AND reviewed=1 AND hidden=0","hidden":"is_test=1 AND hidden=1"}
                data["test_counts"]={k:db.execute("SELECT count(*) FROM tributes WHERE "+v).fetchone()[0] for k,v in test_rules.items()}
                return respond(start,"200 OK",data)
            if path=="/memorial-admin/api/action" and method=="POST":
                data=body(env);action=data.get("action");ids=data.get("ids")
                if not isinstance(ids,list) or not 1<=len(ids)<=100 or not all(isinstance(x,str) and ID_RE.fullmatch(x) for x in ids): fail("400 Bad Request","invalid")
                sql={"review":"UPDATE tributes SET reviewed=1","hide":"UPDATE tributes SET hidden=1","restore":"UPDATE tributes SET hidden=0","delete":"DELETE FROM tributes"}.get(action)
                if not sql: fail("400 Bad Request","invalid")
                db.execute(sql+" WHERE id IN ("+",".join("?" for _ in ids)+")",ids);db.commit();cached_public.cache_clear()
                return respond(start,"200 OK",{"ok":True})
            if path=="/memorial-admin/api/settings" and method=="POST":
                data=body(env)
                if type(data.get("enabled")) is not bool: fail("400 Bad Request","invalid")
                vals={"enabled":"1" if data["enabled"] else "0","founder_nl":clean(data.get("nl",""),1000),"founder_en":clean(data.get("en",""),1000)}
                db.executemany("UPDATE settings SET value=? WHERE key=?",[(v,k) for k,v in vals.items()]);db.commit();cached_public.cache_clear()
                return respond(start,"200 OK",{"ok":True})
            if path=="/memorial-admin/api/test" and method=="POST":
                data=body(env);action=data.get("action")
                if action not in ("generate","clear"): fail("400 Bad Request","invalid")
                db.execute("BEGIN IMMEDIATE")
                db.execute("DELETE FROM tributes WHERE is_test=1")
                if action=="generate":
                    samples=[
                        ("TEST · Anna","Nederland","Fictief testbericht: dank voor alle lessen en de liefde voor het schaakspel."),
                        ("TEST · Alex","Canada","Fictional test tribute: Your lessons made chess feel accessible. Thank you for the inspiration."),
                        ("TEST · Léa","France","Message de test fictif : merci pour les leçons et la passion du jeu."),
                        ("TEST · José","España","Mensaje de prueba ficticio: gracias por compartir tu pasión por el ajedrez."),
                        ("TEST · さくら","日本","テストメッセージ：チェスの楽しさを伝えてくれてありがとう。"),
                        ("TEST · نور","مصر","رسالة اختبار: شكراً على الدروس و حب الشطرنج."),
                        ("","","Fictief anoniem testbericht. " * 22)]
                    rows=[]
                    for i in range(500):
                        name,country,msg=samples[i%len(samples)]
                        rows.append((secrets.token_hex(16),name,country,msg[:1000],now()-i))
                    db.executemany("INSERT INTO tributes(id,name,country,message,created,is_test) VALUES(?,?,?,?,?,1)",rows)
                return respond(start,"200 OK",{"ok":True,"test":500 if action=="generate" else 0})
            fail("404 Not Found","not_found")
    except HTTPError as exc:
        return respond(start,exc.status,{"error":exc.code},headers)
    except (sqlite3.OperationalError,ValueError):
        return respond(start,"503 Service Unavailable",{"error":"unavailable"},headers)

init()
application=app
