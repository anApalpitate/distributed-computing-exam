"""Corrections for the column structure of the course editions (one-based pages)."""

import re
import unicodedata

import pymupdf as f


# Offsets are in PDF points. Preserve the parser's original indices for crop names.
def ordered(n, k, pg, page):
    blocks = page["boxes"].copy()

    def literals(r):
        rect = f.Rect(r)
        lines = [
            a[4]
            for a in pg.get_text("blocks")
            if rect.contains(f.Point(a[0] + 1, a[1] + 1))
        ]
        s = unicodedata.normalize("NFKC", "\n".join(lines))
        s = re.sub(r"\.{5,}", "", s)
        return re.sub(
            r"\s+", " ", re.sub(r"(?<=[a-z])-\s*\n+\s*(?=[a-z])", "", s)
        ).strip()

    def synthetic(x, y, s):
        return dict(
            index=800 + len(blocks),
            bbox=[x, y, x + 100, y + 5],
            pos=[0, 0],
            literal=s,
            **{"class": "text"},
        )

    if n == 14 and 35 <= k <= 43:
        # The highlighter splits ligatures in the prompt appendix. Keep the
        # highlighted original below and reflow the actual PDF text here.
        result = []
        for x, y, r, z, src, *_ in pg.get_text("blocks"):
            if y > 735:
                continue
            t = unicodedata.normalize("NFKC", src.strip())
            t = re.sub(r"(?<=[a-z])-\n(?=[a-z])", "", t)
            t = re.sub(r"(?m)^PROMPT FOR (.*)$", r"### PROMPT FOR \1\n", t)
            t = re.sub(r"(?m)^([GH])\nAppendix:", r"### \1 Appendix:", t)
            t = re.sub(r"(?m)^(Q|A|Explanation|Human): ", r"\n**\1:** ", t)
            t = re.sub(r"(?<!\n)\n(?!\n)", " ", t)
            result.append(synthetic(x, y, t.replace("$", r"\$").strip()))
        return result
    if (n, k) == (21, 5):
        # The detector grouped Table 2, the prose at left and Fig. 3 at right.
        table = dict(blocks[3], bbox=[53, 91, 559, 300], **{"class": "table"})
        figure = dict(blocks[3], index=901, bbox=[317, 305, 559, 582])
        left = [
            synthetic(54, b[1], literals((46, b[1] - 1, 302, b[1] + 3)))
            for b in pg.get_text("blocks")
            if b[0] < 80 and 303 < b[1] < 675 and len(b[4]) > 60
        ]
        return (
            blocks[:3]
            + [table]
            + left
            + [blocks[7], figure, blocks[5], blocks[6], blocks[8]]
        )
    if (n, k) == (17, 1):
        return blocks[:3] + [
            synthetic(75, 400, literals((60, 359, 166, 719))),
            synthetic(169, 360, literals((166, 351, 344, 717))),
            synthetic(351, 360, literals((345, 358, 540, 719))),
        ]
    if (n, k) == (19, 1):
        return blocks[:5] + [
            blocks[8],
            synthetic(47, 355, literals((40, 338, 224, 717))),
            synthetic(230, 355, literals((224, 338, 410, 717))),
        ]
    if (n, k) == (17, 17):
        blocks = blocks[1:] + [
            synthetic(50, 74, literals((47, 70, 225, 134))),
            synthetic(232, 74, literals((226, 70, 420, 134))),
        ]
    if (n, k) == (19, 5):
        blocks = [b for b in blocks if b["index"] not in (4, 5, 7, 8)]
        blocks.extend(
            [
                synthetic(47, 285, literals((40, 265, 222, 600))),
                synthetic(230, 434, literals((225, 434, 410, 475))),
            ]
        )
    if (n, k) == (20, 7):
        blocks = [b for b in blocks if b["index"] not in (11, 13, 14)]
        blocks.extend(
            [
                synthetic(42, 317, literals((37, 315, 211, 662))),
                synthetic(215, 375, literals((210, 374, 382, 491))),
            ]
        )
    if (n, k) == (20, 9):
        blocks = [b for b in blocks if b["index"] not in (11, 12, 13, 15)]
        blocks.extend(
            [
                synthetic(215, 478, literals((210, 475, 383, 742))),
                synthetic(388, 478, literals((385, 475, 553, 580))),
            ]
        )
    if n == 17 and k in (3, 4, 5, 6, 12, 13, 15, 16):
        ext = []
        for item in pg.get_image_info():
            rect = f.Rect(item["bbox"])
            if rect.get_area() < 10000 or any(
                (rect & r).get_area() > 0.8 * rect.get_area() for r in ext
            ):
                continue
            ext.append(rect)
            blocks.append(
                dict(
                    index=900 + len(ext),
                    bbox=list(rect),
                    pos=[0, 0],
                    **{"class": "picture"},
                )
            )
    if n == 22 and k in (2, 3):
        lines = []
        for block in pg.get_text("blocks"):
            if block[1] < 77:
                continue
            cleaned = re.sub(r"\s+", " ", block[4])
            for row in re.split(
                r"(?<=\d) (?=(?:\d+(?:\.\d+)* |References ).*?\.\s*\.)", cleaned
            ):
                m = re.match(r"(.+?)(?:\.\s*){3,}(\d+)\s*$", row)
                if m:
                    lines.append(f"- [{m[1].strip()}](#p{m[2]})")
        blocks.append(synthetic(45, 700, "\n".join(lines)))
    if n == 5 and k == 19:
        return [synthetic(0, 0, "_Blank page in the original PDF._")]
    if n == 18 and k == 1:
        return [
            dict(index=901, bbox=list(pg.rect), pos=[0, 0], **{"class": "picture"})
        ] + [b for b in blocks if b["class"] != "picture"]
    if n == 18 and k == 2:
        blocks = [b for b in blocks if b["class"] != "picture"]
    if (n, k) == (18, 10):
        blocks = blocks[:4] + [
            dict(
                index=901, bbox=[165, 93, 520, 727], pos=[0, 0], **{"class": "picture"}
            )
        ]
    if (n, k) == (18, 11):
        blocks = [b for b in blocks if b["bbox"][0] < 180] + [
            dict(
                index=901, bbox=[191, 145, 550, 731], pos=[0, 0], **{"class": "picture"}
            )
        ]
    if n == 18 and k in (3, 4, 5):
        return sorted(
            blocks, key=lambda b: (b["bbox"][1] > 235, b["bbox"][0] > 250, b["bbox"][1])
        )
    if (n, k) in [(14, 17), (14, 2), (14, 5), (14, 6), (14, 8), (14, 16), (14, 29)]:
        return blocks
    special = {
        1: [6],
        2: [7, 11, 13],
        5: [16],
        6: [11],
        10: [6, 10],
        11: [7, 11],
        15: [5, 12],
        17: list(range(2, 18)),
        18: [7, 8, 10, 11, 12, 13, 14],
        19: [5],
        20: list(range(2, 13)),
        21: [5, 7, 17, 21, 24, 26, 27, 28, 29, 30],
    }
    if k not in special.get(n, []):
        return blocks

    def rank(b):
        x, y, _r, _z = b["bbox"]
        if n == 20:
            return (0 if x < 162 else 1 if x < 370 else 2, y)
        mid = (
            253
            if n == 18
            else (315 if k % 2 == 0 else 226)
            if n == 17
            else 225
            if n == 19
            else pg.rect.width / 2
        )
        if n == 18 and k % 2 == 1:
            mid = 300
        if n == 18 and k == 11:
            mid = 185
        return (int(x >= mid), y)

    return sorted(blocks, key=rank)
