"""Re-render the course PDF pages and compare the saved WebP and PNG pixels."""

import hashlib
import json
from pathlib import Path

import pymupdf as f
from books import key, pdf, picture
from PIL import Image, ImageChops, ImageStat


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def compare(path, expected, exact):
    with Image.open(path) as saved:
        if saved.size != expected.size:
            raise ValueError(f"{path}: size mismatch")
        diff = ImageChops.difference(saved.convert("RGB"), expected)
        if exact and diff.getbbox():
            print(path, "MAE", ImageStat.Stat(diff).mean, flush=True)
        mae = max(ImageStat.Stat(diff).mean)
        if mae > (0.2 if exact else 2):
            raise ValueError(f"{path}: mean error {mae}")
        return round(mae, 3)


def run():
    output = {}
    for n in range(1, 23):
        source = pdf(n)
        rows = json.loads(Path(f"tmp/qa{n}.json").read_text("utf8"))
        with f.open(source) as doc:
            if len(doc) != len(rows):
                raise ValueError(key(n))
            rec = {"pdf": digest(source), "pages": []}
            for pg, row in zip(doc, rows):
                k = pg.number + 1
                fp = Path(f"assets/papers/{n:02}/p{k:02}.webp")
                crops = {}
                for label, kind, path, box in row["regions"]:
                    pad = 3 if kind == "formula" else 2
                    rect = (f.Rect(box) + (-pad, -pad, pad, pad)) & pg.rect
                    compare(path, picture(pg, rect), True)
                    crops[Path(path).name] = digest(Path(path))
                error = compare(fp, picture(pg, pg.rect, 2.5), False)
                rec["pages"].append(
                    {"page": k, "webp": digest(fp), "mae": error, "crops": crops}
                )
            output[key(n)] = rec
            print(n, len(rows), max(r["mae"] for r in rec["pages"]), flush=True)
    Path("audit").mkdir(exist_ok=True)
    Path("audit/images.json").write_text(
        json.dumps(output, indent=2) + "\n", encoding="utf8", newline="\n"
    )


if __name__ == "__main__":
    run()
