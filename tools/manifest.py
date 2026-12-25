import hashlib,json,subprocess
from pathlib import Path
root = Path(__file__).resolve().parents[1]
paths = subprocess.check_output(["git","ls-files","-z"],cwd=root).decode().split(chr(0))
items = {f: hashlib.sha256((root/f).read_bytes()).hexdigest() for f in paths
         if f and f!="manifest.json" and not f.startswith(".github/")}
(root/"manifest.json").write_text(json.dumps(items,indent=2),encoding="utf8")
