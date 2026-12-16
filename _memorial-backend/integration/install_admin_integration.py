"""Run from existing Schaakkanaal tournament admin directory, with three companion files."""
import shutil
import sys
import time
from pathlib import Path

root = Path.cwd()
source = Path(__file__).resolve().parent
app = root / "app.py"
auth = root / "admin_auth.py"
old = app.read_text(encoding="utf-8")
guard = auth.read_text(encoding="utf-8")
assert '@app.before_request' in guard and 'request.path.startswith("/beheer/")' in guard and 'redirect("/beheer/login", code=303)' in guard, "Existing session guard not recognized; stop"
register = "from admin_auth import register_auth\nregister_auth(app)"
assert old.count(register) == 1, "Existing session registration not recognized"
menu = '<button data-panel="triviant">Schaaktriviant</button>'
panel = '<section class="admin-panel" id="panel-triviant" hidden>'
module = 'from admin_triviant import register_triviant\nregister_triviant(app)'
assert all(old.count(x) == 1 for x in (menu, panel, module)), "Existing menu or registration not recognized"
assert 'data-panel="memorial"' not in old and "register_memorial" not in old, "Memorial integration already installed"
assert old.index(register) < old.index(module), "Unexpected authentication registration"
new = old.replace(menu, menu + '\n        <button data-panel="memorial">Naroditsky Memorial</button>')
new = new.replace(panel, (source / "admin_memorial_panel.html").read_text(encoding="utf-8") + "\n" + panel)
new = new.replace(module, module + "\n\nfrom admin_memorial import register_memorial\nregister_memorial(app)")
compile(new, str(app), "exec")
for name in ("admin_memorial.py", "admin_memorial_panel.js"):
    assert not (root / name).exists(), "Destination already exists: " + name
compile((source / "admin_memorial.py").read_text(encoding="utf-8"), "admin_memorial.py", "exec")
if "--check" in sys.argv:
    print("All anchors found; Python code compiles. No changes written.")
    sys.exit(0)
backup = root / ("app-before-memorial-" + time.strftime("%Y%m%d-%H%M%S") + ".py")
shutil.copy2(app, backup)
for name in ("admin_memorial.py", "admin_memorial_panel.js"):
    shutil.copy2(source / name, root / name)
tmp = root / ".app-memorial-install.tmp"
tmp.write_text(new, encoding="utf-8")
shutil.copymode(app, tmp)
tmp.replace(app)
print("Integrated Memorial tab. Backup:", backup)
