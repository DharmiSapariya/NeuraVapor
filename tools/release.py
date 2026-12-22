"""Package tracked files plus compiled local assets from a clean checkout."""
import os
import subprocess
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
os.chdir(root)
target = root.parent / "NeuraVapour-Dewline-Final.zip"
assert (root / "web/dist/index.html").is_file(), "Run make build first"
assert not subprocess.check_output(["git", "status", "--porcelain"]), "Review outstanding changes before packaging"
subprocess.run(["git", "archive", "--prefix=NeuraVapour/", "-o", str(target), "HEAD"], check=True)
with ZipFile(target, "a", compression=ZIP_DEFLATED) as archive:
    for path in sorted(Path("web/dist").rglob("*")):
        if path.is_file():
            archive.write(path, "NeuraVapour/" + str(path))
    assert not any(n.endswith((".csv", "/.env", ".pyc")) or "/node_modules/" in n for n in archive.namelist())
    assert archive.testzip() is None
    print(target.name, len(archive.namelist()), "entries verified")
