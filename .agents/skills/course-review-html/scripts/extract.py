"""Extract position-labelled reading copies. Never replace the originals."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from pathlib import Path

TEXT = {".txt", ".md", ".markdown", ".csv", ".tsv", ".srt", ".vtt"}
PICTURES = {".jpg", ".jpeg", ".png", ".webp", ".tiff", ".tif", ".bmp", ".heic"}
SKIP = {"node_modules", "__pycache__", "tmp", "venv"}
MARK = "course-review-extract-v1"


def inventory(paths, output):
    found = set()
    for path in paths:
        if not path.exists():
            raise ValueError(f"找不到材料 {path}")
        if path.is_file():
            found.add(path.resolve())
            continue
        for file in path.rglob("*"):
            parts = file.relative_to(path).parts
            if any(p.startswith((".", "~$")) or p.lower() in SKIP for p in parts):
                continue
            if output not in file.resolve().parents and file.is_file() and not file.is_symlink():
                found.add(file.resolve())
    return sorted(found, key=lambda f: str(f).casefold())


def shape_text(shapes, flags, index):
    for shape in shapes:
        if hasattr(shape, "shapes"):
            yield from shape_text(shape.shapes, flags, index)
        elif shape.has_table:
            for row in shape.table.rows:
                yield " | ".join(cell.text.replace("\n", " ") for cell in row.cells)
        elif shape.has_text_frame:
            yield shape.text
        else:
            flags.setdefault("图像、图表或嵌入对象，请回看原页", []).append(index)


def read_source(path, flags, encoding):
    ext = path.suffix.lower()
    if ext in TEXT:
        return "行", path.read_text(encoding=encoding).splitlines()
    if ext == ".pdf":
        import pymupdf

        with pymupdf.open(path) as pdf:
            if pdf.needs_pass:
                raise ValueError("需要可读取的 PDF 版本")
            pages = []
            for number, page in enumerate(pdf, 1):
                # Coordinate sorting can join separate columns into one line.
                blocks = [b for b in page.get_text("blocks", sort=False) if b[6] == 0]
                middle = page.rect.width / 2
                long = [b for b in blocks if len(b[4].strip()) >= 60]
                if any(b[2] <= middle + 5 for b in long) and any(b[0] >= middle - 5 for b in long):
                    flags.setdefault("疑似分栏，请核对阅读顺序", []).append(number)
                pages.append("\n".join(b[4].rstrip() for b in blocks))
            return "页", pages
    if ext == ".pptx":
        from pptx import Presentation

        slides = []
        for i, slide in enumerate(Presentation(path).slides, 1):
            lines = list(shape_text(slide.shapes, flags, i))
            if slide.has_notes_slide:
                notes = slide.notes_slide.notes_text_frame
                if notes and notes.text.strip():
                    lines.append("【讲者备注】\n" + notes.text)
            slides.append("\n".join(lines))
        return "幻灯片", slides
    if ext == ".docx":
        from docx import Document
        from docx.table import Table

        blocks = []
        for item in Document(path).iter_inner_content():
            if isinstance(item, Table):
                blocks.append("\n".join(" | ".join(c.text for c in r.cells) for r in item.rows))
            else:
                blocks.append(item.text)
        return "正文块", blocks
    if ext in PICTURES:
        flags["图片未识别，需读图或 OCR 校对"] = [1]
        return "图", [""]
    raise ValueError("只登记文件，请用对应工具读取或转换副本")


def digest(path):
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def extract(files, output, key, encoding):
    manifest = {"format": MARK, "sources": {}, "files": []}
    known = {}
    failed = 0
    for path in files:
        item = {"file": path.name}
        manifest["files"].append(item)
        try:
            checksum = item["sha256"] = digest(path)
            if checksum in known:
                item["duplicateOf"] = known[checksum]
                continue
            source_id = key or "s-" + checksum[:12]
            flags = {}
            unit, parts = read_source(path, flags, encoding)
            if not parts:
                raise ValueError("未取得任何位置，需检查原件")
            if unit in ("页", "幻灯片"):
                sparse = [i for i, s in enumerate(parts, 1) if len(re.sub(r"\s", "", s)) < 30]
                if sparse:
                    flags["文本稀少，需对照原图，可能是扫描件或空页"] = sparse
            if unit != "图" and not any(s.strip() for s in parts):
                flags["无可用文字，需单独读取"] = list(range(1, len(parts) + 1))
            if unit != "图":
                text = "\n".join(
                    (f"{i}\t{s}" if unit == "行" else f"\n=== {source_id} · 第 {i} {unit} ===\n{s.strip()}")
                    for i, s in enumerate(parts, 1)
                )
                item["text"] = source_id + ".txt"
                (output / item["text"]).write_text(text + "\n", encoding="utf-8", newline="\n")
            item["id"] = source_id
            if flags:
                item["review"] = {k: sorted(set(v)) for k, v in flags.items()}
            manifest["sources"][source_id] = {"title": path.name, "unit": unit, "total": len(parts)}
            known[checksum] = source_id
        # Each optional parser uses its own exception types. Report the file and
        # return a failing status after extracting the other independent inputs.
        except Exception as e:  # noqa: BLE001
            item["error"] = f"{type(e).__name__} {e}"
            failed += 1
            print(f"未提取 {path.name} · {item['error']}")
    (output / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n"
    )
    flagged = sum("review" in f for f in manifest["files"])
    print(f"文件 {len(files)} · 登记来源 {len(known)} · 重复 {len(files)-len(known)-failed} · "
          f"需看提示 {flagged} · 未提取 {failed} · {output / 'manifest.json'}")
    return 1 if failed else 0


def main():
    parser = argparse.ArgumentParser(description="按页、幻灯片、正文块或行提取复习资料索引。图片只登记。")
    parser.add_argument("paths", type=Path, nargs="+", help="选定的文件或纯资料目录，可传多个")
    parser.add_argument("-o", "--out", type=Path, required=True, help="新建或空的工作目录")
    parser.add_argument("--id", help="单文件可指定稳定来源 ID")
    parser.add_argument("--encoding", default="utf-8-sig", help="纯文本输入编码")
    args = parser.parse_args()
    output = args.out.resolve()
    try:
        if output.exists() and (not output.is_dir() or any(output.iterdir())):
            raise ValueError("请指定新目录或空目录，避免覆盖已有文件")
        files = inventory(args.paths, output)
        if not files:
            raise ValueError("没有发现材料")
        if args.id is not None and (len(files) != 1 or not re.fullmatch("[a-zA-Z0-9][a-zA-Z0-9_-]*", args.id)):
            raise ValueError("--id 仅用于单文件，须以字母或数字开头，可含 - 和 _")
        output.mkdir(parents=True, exist_ok=True)
        return extract(files, output, args.id, args.encoding)
    except (OSError, ValueError) as e:
        parser.error(str(e))


if __name__ == "__main__":
    raise SystemExit(main())
