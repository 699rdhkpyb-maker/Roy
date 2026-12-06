#!/usr/bin/env python3
"""Check that every asset referenced by the site exists locally and is served online."""
import argparse
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://yunxiu-mountain.app.workbuddy.host"
SHARECODE = "JLKOKBH6WO"
ASSET_RE = re.compile(r"assets/[A-Za-z0-9_./-]+\.(?:mp4|jpg|jpeg|png|gif|webp|mp3|wav|m4a|js|css)")


def collect_refs():
    files = [ROOT / "index.html"] + sorted(ROOT.glob("*.js")) + sorted(ROOT.glob("*.css"))
    refs = set()
    for path in files:
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        for match in ASSET_RE.findall(text):
            refs.add(match)
    return sorted(refs)


def online_status(rel):
    url = f"{SITE}/{rel}?sharecode={SHARECODE}"
    request = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "douxiu-check/1.0"})
    try:
        with urllib.request.urlopen(request, timeout=25) as response:
            return response.status
    except urllib.error.HTTPError as exc:
        return exc.code
    except Exception as exc:
        return f"ERR:{type(exc).__name__}"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--no-online", action="store_true", help="skip HTTP checks")
    args = parser.parse_args()

    refs = collect_refs()
    print(f"Referenced assets: {len(refs)}")
    local_missing = [rel for rel in refs if not (ROOT / rel).exists()]
    if local_missing:
        print("LOCAL MISSING:")
        for rel in local_missing:
            print("  - " + rel)
    else:
        print("Local files: all present")

    if args.no_online:
        return 1 if local_missing else 0

    online_bad = []
    for rel in refs:
        status = online_status(rel)
        if status != 200:
            online_bad.append((rel, status))
    if online_bad:
        print("ONLINE NOT 200:")
        for rel, status in online_bad:
            print(f"  - {status} {rel}")
    else:
        print("Online assets: all HTTP 200")

    failed = bool(local_missing or online_bad)
    print("RESULT: " + ("FAIL" if failed else "PASS"))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
