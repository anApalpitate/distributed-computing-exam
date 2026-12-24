"""Extract ordered Markdown blocks. Intermediate layout is kept out of git."""

import hashlib
import json
import os
import sys
from pathlib import Path

import pymupdf as fitz
from pymupdf4llm.helpers.document_layout import parse_document

os.chdir(Path(__file__).resolve().parents[1])
Path("tmp").mkdir(exist_ok=True)
args = [x for x in sys.argv[1:] if x != "--refresh"]
for n in map(int, args or range(1, 23)):
    src = next(Path("essays").glob(f"文献{n} *.pdf"))
    cache = Path(f"tmp/{n}.json")
    stamp = cache.with_suffix(".sha256")
    digest = hashlib.sha256(src.read_bytes()).hexdigest()
    if (
        "--refresh" not in sys.argv
        and cache.exists()
        and stamp.exists()
        and stamp.read_text() == digest
    ):
        continue
    print("Parsing", n, flush=True)
    with fitz.open(src) as d:
        out = []
        for j in range(0, len(d), 5):
            r = parse_document(
                d,
                pages=list(range(j, min(j + 5, len(d)))),
                use_ocr=False,
                force_text=False,
                show_progress=False,
                render_html_tables=False,
            )
            for p in r.pages:
                for i, b in enumerate(p.boxes):
                    if b.boxclass in ("picture", "formula"):
                        b.image = f"box{i}"
            chunks = r.to_markdown(page_chunks=True)
            for pg, ck in zip(r.pages, chunks):
                out.append({"md": ck["text"], "boxes": ck["page_boxes"]})
        if len(out) != len(d):
            raise ValueError(f"{src}: incomplete extraction")
        pending = cache.with_suffix(".tmp")
        pending.write_text(json.dumps(out, ensure_ascii=False), encoding="utf8")
        pending.replace(cache)
        stamp.write_text(digest, encoding="ascii")
        print(n, "pages", len(d), flush=True)
