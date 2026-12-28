"""Compare the local HTML with an optional Git tree and/or published HTTP response. Read only."""
import argparse
import hashlib
from pathlib import Path
import subprocess
from urllib.parse import urlsplit
from urllib.request import Request, urlopen


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("html", type=Path)
    p.add_argument("--url")
    p.add_argument("--ref", help="Git ref in HTML's directory, such as origin/gh-pages")
    p.add_argument("--path", default="index.html", help="HTML path within Git tree")
    p.add_argument("--only", nargs="+", help="Exact allowed list of repository paths for a dedicated publishing branch")
    p.add_argument("--timeout", type=float, default=20)
    a = p.parse_args()
    if a.only and not a.ref:
        p.error("--only needs --ref")
    if not (a.url or a.ref):
        p.error("pass --url or --ref")
    body = a.html.read_bytes()
    if not body:
        p.error("empty input")
    def compare(label, content):
        ok = body == content
        print(label, len(content), hashlib.sha256(content).hexdigest(), "OK" if ok else "MISMATCH")
        return ok
    ok = compare("local", body)
    if a.ref:
        def git(*args):
            return subprocess.check_output(["git", *args], cwd=a.html.resolve().parent)
        rev = git("rev-parse", "--verify", "--end-of-options", a.ref+"^{commit}").decode().strip()
        if a.only:
            files = set(filter(None, git("ls-tree", "-rz", "--full-tree", "--name-only", rev).decode().split("\0")))
            if files != set(a.only):
                print("Unexpected or missing paths:", sorted(files ^ set(a.only)))
                ok = False
        ok &= compare(rev, git("show", rev+":"+a.path))
    if a.url:
        url = urlsplit(a.url)
        if url.scheme not in ("http","https") or not url.hostname or url.username is not None:
            p.error("use an HTTP(S) URL without credentials")
        req = Request(a.url, headers={"Cache-Control":"no-cache","Accept-Encoding":"identity"})
        with urlopen(req, timeout=a.timeout) as response:
            ok &= compare("HTTP "+str(response.status), response.read())
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
