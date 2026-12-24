"""Rebuild the English readers, images and per-page inspection ledger."""

import hashlib
import json
import os
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path
from urllib.parse import quote

import pymupdf as f
from columns import ordered
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
names = [
    "MapReduce",
    "Bigtable",
    "Spanner",
    "eRPC",
    "FaSST",
    "Breakwater",
    "NEBULA",
    "HydraRPC",
    "NetRPC",
    "PagedAttention",
    "AlpaServe",
    "Transformer",
    "RAG",
    "CoT",
    "DianNao",
    "NVIDIA-A100",
    "Tesla",
    "CUDA",
    "Pascal-NVLink",
    "TPU",
    "CDNA3",
    "CloudMatrix384",
]


def key(n):
    return f"{n:02}-{names[n - 1]}"


def pdf(n):
    return next(Path("essays").glob(f"文献{n} *.pdf"))


def raw(n):
    return json.loads(Path(f"tmp/{n}.json").read_text("utf8"))


def terms(s):
    s = unicodedata.normalize("NFKC", s.lower())
    return Counter(re.findall("[a-z0-9]{2,}", s))


def table_ok(s):
    rows = [x.strip("|").split("|") for x in s.splitlines() if x.startswith("|")]
    return (
        len(rows) > 2
        and 2 <= len(rows[0]) <= 7
        and len(set(map(len, rows))) == 1
        and all(x.strip() for x in rows[0])
        and s.count("<br>") < 4
        and "Col" + "2|" not in s
        and not re.search(r"\|Col\d+|\|[ \t]*\|", s)
    )


def picture(pg, rect, scale=3):
    pix = pg.get_pixmap(matrix=f.Matrix(scale, scale), clip=rect, alpha=False)
    return Image.frombytes("RGB", (pix.width, pix.height), pix.samples)


def tidy(s):
    s = re.sub(r"(?m)^- \*\*˲\*\* ", "- ", s)
    s = re.sub(r"\.{6,}", "…", s)
    s = re.sub(r"^\s*(?:\.{4,}\s*)+$", "", s)
    s = re.sub(r"([a-z])-\s*\n([a-z])", r"\1\2", s)
    s = s.translate(
        str.maketrans(
            {"ﬁ": "fi", "ﬀ": "ff", "ﬂ": "fl", "ﬃ": "ffi", "ﬄ": "ffl", "\xad": ""}
        )
    )
    s = re.sub(r"[\x00-\x08\x0b-\x1f]", "", s)
    s = re.sub(r"\[([^\]]+)\]\((?:https?://|mailto:)[^\n]*?\)", r"\1", s)
    s = re.sub(r"(?m)^[ \t]*(#{1,6}) +", "### ", s)
    s = re.sub(r"(?m)[ \t]+$", "", s)
    s = re.sub(r"(?m)^(?:---+|\*\*\*+)$", "", s)
    return s.strip()


def save(p, s):
    p.write_text(s.strip() + "\n", encoding="utf8", newline="\n")


def book(n):
    Path("markdown").mkdir(exist_ok=True)
    src = pdf(n)
    j = raw(n)
    folder = Path("assets/papers") / f"{n:02}"
    folder.mkdir(exist_ok=True, parents=True)
    with f.open(src) as doc:
        if (
            len(j) != len(doc)
            or Path(f"tmp/{n}.sha256").read_text()
            != hashlib.sha256(src.read_bytes()).hexdigest()
        ):
            raise ValueError(f"{src}: refresh layout with parse.py")
        fix = json.loads(Path("scripts/corrections.json").read_text("utf8"))
        head = f"# {key(n)}\n\n[原始 PDF](../{quote(src.as_posix())}) · [三层笔记](../review/{key(n)}.md) · [校对记录](../audit/pages.md) · [全部论文](../README.md)"
        content = [
            head,
            "**按 PDF 页码定位**　"
            + " · ".join(f"[{i}](#p{i})" for i in range(1, len(doc) + 1)),
        ]
        rows = []
        details = []
        for k, (pg, page) in enumerate(zip(doc, j), 1):
            link = f"../{quote(src.as_posix())}#page={k}"
            part = []
            fig = tbl = eq = 0
            regions = []
            excluded = []
            for b in ordered(n, k, pg, page):
                idx = b["index"]
                label = f"{n}.{k}.{idx}"
                kind = b["class"]
                s = tidy(b.get("literal", page["md"][slice(*b["pos"])]))
                if n == 20:
                    # The TPU magazine layout wraps individual bullets across lines.
                    if kind == "list-item" and s.startswith("- "):
                        s = re.sub(r"(?<=[a-z])-\n\n- (?=[a-z])", "", s)
                        s = s.replace("\n\n- ", " ")
                    s = (
                        s.replace("**˽ ", "**")
                        .replace("**˲** ", "\n\n- ")
                        .replace(" ˲ ", "\n\n- ")
                        .strip()
                    )
                if (
                    n == 18
                    and k > 1
                    and s == "### Scalable Parallel PROGRAMMING with CUDA"
                ):
                    continue
                rect = f.Rect(b["bbox"])
                if "�" in s and n in (16, 19, 22):
                    s = (
                        s.replace("�c 2017", "© 2017")
                        .replace("� 2021", "© 2021")
                        .replace("�", "✉" if n == 22 else "×")
                    )
                if kind in ("page-header", "page-footer") and len(s) < 240:
                    excluded.append(rect)
                    continue
                override = fix.get(label)
                if override == "skip":
                    excluded.append(rect)
                    continue
                ispic = kind in ("picture", "formula", "table") or override == "image"
                if ispic:
                    pad = 3 if kind == "formula" else 2
                    rect = (rect + (-pad, -pad, pad, pad)) & pg.rect
                    if rect.is_empty:
                        continue
                    fn = folder / f"p{k:02}-{idx:02}.png"
                    if not fn.exists() or not os.getenv("REUSE_IMAGES"):
                        picture(pg, rect).save(fn)
                    img = f"![{key(n)} · p. {k} · {kind} {idx}](../{fn.as_posix()})"
                    regions.append((label, kind, str(fn), b["bbox"]))
                    excluded.append(rect)
                    if override and override != "image":
                        s = override
                    elif kind != "table" or not table_ok(s) or override == "image":
                        s = ""
                    if s:
                        if s.startswith("$$"):
                            eq += 1
                        elif s.startswith("|"):
                            tbl += 1
                        s += f"\n\n[对照原图](../{fn.as_posix()})"
                    else:
                        fig += 1
                        s = img
                else:
                    if override:
                        s = override
                    if not s:
                        continue
                    if kind == "caption":
                        s = "> " + s.replace("\n", "\n> ").replace("\n> \n", "\n>\n")
                part.append(s)
            body = "\n\n".join(part)
            for a, z in fix.get(f"{n}.{k}", []):
                body = body.replace(a, z)
            body = re.sub(r"(?m)[ \t]+$", "", body)
            full = pg.get_text("words")
            tokens = " ".join(
                w[4]
                for w in full
                if not any(
                    f.Point((w[0] + w[2]) / 2, (w[1] + w[3]) / 2) in r for r in excluded
                )
            )
            missing = terms(tokens) - terms(body)
            lost = list(missing.elements())
            # Preserve a facsimile for character, label, punctuation and formula comparisons.
            fp = folder / f"p{k:02}.webp"
            if not fp.exists() or not os.getenv("REUSE_IMAGES"):
                picture(pg, pg.rect, 2.5).save(fp, quality=90, method=2)
            thumb = f"../{fp.as_posix()}"
            nav = []
            if k > 1:
                nav.append(f"[上一页](#p{k - 1})")
            if k < len(doc):
                nav.append(f"[下一页](#p{k + 1})")
            turns = " · ".join(nav)
            section = f'<a id="p{k}"></a>\n\n## Page {k}\n\n[PDF 第 {k} 页]({link}) · [本页原版]({thumb}) · {turns} · [回到页码](#top)\n\n{body}\n\n<details>\n<summary>展开整页对照 · {k}</summary>\n\n![Page {k}]({thumb})\n\n</details>'
            content.append(section)
            rows.append([k, len(full), len(lost), fig, tbl, eq])
            details.append(
                {
                    "n": n,
                    "k": k,
                    "lost": lost,
                    "regions": regions,
                    "text": body,
                    "src": len(full),
                }
            )
        save(
            Path("markdown") / (key(n) + ".md"),
            '<a id="top"></a>\n\n' + "\n\n".join(content),
        )
        Path(f"tmp/qa{n}.json").write_text(
            json.dumps(details, ensure_ascii=False), encoding="utf8"
        )
        print(
            n,
            len(rows),
            "pages;",
            sum(len(x["regions"]) for x in details),
            "crops",
            flush=True,
        )


if __name__ == "__main__":
    for n in map(int, sys.argv[1:]) if len(sys.argv) > 1 else range(1, 23):
        book(n)
