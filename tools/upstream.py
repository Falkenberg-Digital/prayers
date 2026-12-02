"""Where tiny-voca-de lives (TINY_VOCA_DIR, default ../tiny-voca-de) and a check that its files are the pinned ones."""
import hashlib
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UPSTREAM = Path(os.environ.get("TINY_VOCA_DIR", ROOT.parent / "tiny-voca-de")).resolve()
PIN = json.loads((ROOT / "upstream.json").read_text(encoding="utf-8"))


def path(name):
    """A pinned upstream file, after checking its SHA-256 against upstream.json."""
    p = UPSTREAM / name
    if not p.exists():
        raise SystemExit(f"missing {p}: clone {PIN['repository']} next to prayers/ (or set TINY_VOCA_DIR) "
                         f"and download release {PIN['release']} into weights/")
    if hashlib.sha256(p.read_bytes()).hexdigest() != PIN["sha256"][name]:
        raise SystemExit(f"{p} differs from the version pinned in upstream.json")
    return p
