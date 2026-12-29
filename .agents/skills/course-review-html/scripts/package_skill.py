"""Validate this skill, compare an installed copy or create a reproducible, allowlisted ZIP."""
import argparse
from pathlib import Path
import re
import sys
from tempfile import NamedTemporaryFile
from zipfile import BadZipFile, ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
NAME = "course-review-html"
FILES = set("""
SKILL.md agents/openai.yaml
assets/example.json assets/reader.css assets/reader.html assets/reader.js
references/build.md references/diagrams.md references/curation.md references/design.md references/existing.md
references/paper-reading.md references/sources.md references/verification.md
scripts/audit_bank.py scripts/audit_diagrams.py scripts/audit_layout.cjs scripts/audit_narratives.py scripts/build.py
scripts/check_exam.cjs scripts/check_navigation.cjs scripts/check_reading.cjs scripts/extract.py
scripts/package_skill.py scripts/smoke.cjs scripts/verify_release.py
""".split())


def tree(root):
    actual = {}
    for entry in root.rglob("*"):
        if entry.is_symlink() or getattr(entry, "is_junction", lambda: False)():
            raise ValueError(f"Unexpected link: {entry.name}")
        rel = entry.relative_to(root)
        if not entry.is_file() or "__pycache__" in rel.parts:
            continue
        actual[rel.as_posix()] = entry
    if FILES != actual.keys():
        raise ValueError(f"{root} missing or extra files: {sorted(FILES ^ actual.keys())}")
    return {k: actual[k].read_bytes() for k in sorted(FILES)}


def check_links(files):
    for name, data in files.items():
        if not data.strip():
            raise ValueError(f"Empty: {name}")
        if not name.endswith(".md"):
            continue
        for ref in re.findall(r"\]\(([^)\s]+)\)", data.decode("utf8")):
            if ref.startswith(("https://", "http://", "#")):
                continue
            target = (ROOT / name).parent / ref.partition("#")[0]
            if target.resolve().relative_to(ROOT).as_posix() not in files:
                raise ValueError(f"Missing link: {name} -> {ref}")


def verify(path, files):
    with ZipFile(path) as z:
        expected = {NAME + "/" + k for k in files}
        if set(z.namelist()) != expected or len(z.namelist()) != len(files):
            raise ValueError("ZIP manifest differs or contains duplicate entries")
        for k, data in files.items():
            if z.read(NAME + "/" + k) != data:
                raise ValueError(f"ZIP differs: {k}")


def write_zip(path, files):
    if path.suffix.lower() != ".zip" or path.resolve().is_relative_to(ROOT) or path.is_symlink():
        raise ValueError("Choose a .zip outside the skill directory")
    if path.exists():
        if not path.is_file():
            raise ValueError("Output is not a file")
        with ZipFile(path) as old:
            names = set(old.namelist())
            if NAME+"/SKILL.md" not in names or names - {NAME+"/"+k for k in files}:
                raise ValueError("Refusing to replace an unrelated archive or discard extra entries")
    with NamedTemporaryFile(dir=path.parent, delete=False) as temp:
        staged = Path(temp.name)
    try:
        with ZipFile(staged, "w") as z:
            for name, data in files.items():
                info = ZipInfo(NAME + "/" + name)
                info.create_system = 3
                info.external_attr = 0o100644 << 16
                z.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
        verify(staged, files)
        staged.replace(path)
    finally:
        staged.unlink(missing_ok=True)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--installed", type=Path, help="Compare files without changing the installed copy")
    mode = p.add_mutually_exclusive_group()
    mode.add_argument("--write-zip", type=Path)
    mode.add_argument("--check-zip", type=Path)
    args = p.parse_args()
    files = tree(ROOT)
    check_links(files)
    if args.installed:
        other = tree(args.installed.resolve())
        changed = [k for k in files if files[k] != other[k]]
        if changed:
            raise ValueError(f"Installed copy differs: {changed}")
    if args.write_zip:
        write_zip(args.write_zip, files)
    if args.check_zip:
        verify(args.check_zip, files)
    print(NAME, len(files), "files OK", args.installed or "", args.write_zip or args.check_zip or "")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, BadZipFile) as error:
        print(error, file=sys.stderr)
        sys.exit(1)
