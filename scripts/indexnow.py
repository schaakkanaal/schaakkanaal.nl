import os, json, subprocess, urllib.request, xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlsplit
host = "schaakkanaal.nl"
key = "a4d8c93e1b624f70b51e8d239ac607fe"
root = ET.parse("sitemap.xml")
urls = [e.text for e in root.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())
before = event.get("before")
if before and before != "0"*40:
    changed = set(subprocess.check_output(["git","diff","--name-only",before,os.environ["GITHUB_SHA"]],text=True).splitlines())
    urls = [u for u in urls if (urlsplit(u).path.lstrip("/") + ("index.html" if u.endswith("/") else "")) in changed]
if not urls:
    print("No changed public HTML pages")
    raise SystemExit(0)
keyurl = f"https://{host}/{key}.txt"
assert urllib.request.urlopen(keyurl,timeout=30).read().decode().strip() == key
payload = json.dumps(dict(host=host,key=key,keyLocation=keyurl,urlList=urls)).encode()
req = urllib.request.Request("https://api.indexnow.org/indexnow",data=payload,headers={"Content-Type":"application/json; charset=utf-8"},method="POST")
with urllib.request.urlopen(req,timeout=30) as response:
    print("IndexNow status:",response.status,"URLs:",urls)
