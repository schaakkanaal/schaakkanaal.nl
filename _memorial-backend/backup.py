"""Consistent local snapshot; copy backups off-server separately."""
import datetime, os, sqlite3
from pathlib import Path
os.umask(0o077)
root=Path(os.environ.get("MEMORIAL_DB","/var/lib/schaakkanaal-memorial/tributes.db"))
directory=root.parent/"backups";directory.mkdir(mode=0o700,exist_ok=True)
target=directory/("tributes-"+datetime.date.today().isoformat()+".db")
temp=target.with_suffix(".tmp")
with sqlite3.connect("file:"+str(root)+"?mode=ro",uri=True) as src,sqlite3.connect(temp) as dst:
    src.backup(dst)
os.replace(temp,target)
for old in sorted(directory.glob("tributes-*.db"))[:-14]:old.unlink()
print(target)
