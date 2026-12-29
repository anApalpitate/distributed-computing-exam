"""Bind inline figures to stable story IDs without renumbering reading anchors."""
import json
import re
from study import ROOT, fail, read


def collect(chapters, partial=False):
    available = {}
    for c in chapters:
        for t in c["topics"]:
            available[t["id"]] = (c, t.get("story"))
        if c.get("evidence"):
            available[c["id"] + "-evidence"] = (c, c["evidence"])
    charts = {}
    for key, chart in json.loads(read(ROOT / "guides/visuals.json")).items():
        if partial and key not in available:
            continue
        fail(key in available, f"图表缺少对应讲稿 {key}")
        chapter, story = available[key]
        kind = chart["kind"]
        fail(all(chart[f].strip() for f in ("title", "source", "note")), f"{key} 缺图题、来源或说明")
        if story:
            pages = chart["pages"]
            fail(re.fullmatch(r"\d+(–\d+)?", pages), f"{key} 图表页码格式错误")
            bounds = pages.split("–")
            fail(1 <= int(bounds[0]) <= int(bounds[-1]) <= chapter["pages"], f"{key} 图表页码越界")
        if "after" in chart:
            anchor = chart.pop("after")
            hits = [i for i, p in enumerate(story["paragraphs"]) if anchor in p]
            fail(len(hits) == 1, f"{key} 请核对插图位置 {anchor}")
            chart["at"] = hits[0]
        rows = chart.get("rows", [])
        if kind in ("table", "matrix", "replay"):
            fail(rows and len(chart["columns"]) == 3 and all(
                len(r) == 3 and all(s.strip() for s in r) for r in rows), f"{key} 表格缺列")
            if kind == "replay":
                fail(len(chart["steps"]) == len(rows) and all(chart["steps"]), f"{key} 推演步骤缺失")
        elif kind == "bars":
            fail(rows and all(label and 0 <= value <= chart.get("max", value)
                              for label, value in rows) and max(v for _, v in rows) > 0, f"{key} 柱长错误")
        elif kind == "timeline":
            fail(rows and all(len(r) > 1 for r in rows), f"{key} 时序为空")
            for _, *spans in rows:
                last = 0
                for start, end, text, tone in spans:
                    fail(last <= start < end and text and tone in range(4), f"{key} 时段重叠或缺少标签")
                    last = end
        else:
            fail(kind in {"memory", "mask", "warp", "csr", "torus", "bits", "lineage", "fork", "rpc"},
                 f"{key} 未知图表 {kind}")
        charts[key] = chart
    return charts
