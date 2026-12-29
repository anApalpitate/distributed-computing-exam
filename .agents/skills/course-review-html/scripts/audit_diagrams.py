"""Check Exam diagram coverage and reading-position compatibility without running HTML."""
import argparse
import json
from pathlib import Path
import re
import sys

from audit_bank import load


def text(value):
    return isinstance(value, str) and bool(value.strip())


def index_steps(chapter, errors, *, legacy=False):
    cid = chapter["id"]
    diagram = chapter.get("diagrams") or {}
    events = diagram.get("events", [])
    steps = {}
    for i, event in enumerate(events):
        # Readers predating stable IDs saved the zero-based row index.
        key = event.get("id", i if legacy else None)
        if type(key) is not int or key < 0 or key in steps:
            errors.append(f"{cid} 第 {i+1} 步 ID 缺失、重复或无效")
        else:
            steps[key] = event.get("key")
    return steps


def audit(data, before=None):
    errors, papers, current = [], [], {}
    for chapter in data["chapters"]:
        if not (chapter.get("file") or "diagrams" in chapter):
            continue
        cid = chapter["id"]
        if cid in current:
            errors.append(f"{cid} 重复篇号")
        current[cid] = index_steps(chapter, errors)
        topics = {t["id"] for t in chapter["topics"]}
        diagram = chapter.get("diagrams") or {}
        actors = diagram.get("actors", [])
        graph = diagram.get("graph", {})
        events = diagram.get("events", [])
        if not (graph and events and topics):
            errors.append(f"{cid} 缺组件、动作或知识点")
        if not (isinstance(actors, list) and len(actors) == 4 and all(map(text, actors))):
            errors.append(f"{cid} 流程参与方无效")
        for slot, node in graph.items():
            if not re.fullmatch("[a-l]", slot) or not all(text(node.get(k)) for k in ("kind", "name", "value", "role")):
                errors.append(f"{cid} 组件 {slot} 位置或说明不完整")
        used, linked = set(), set()
        for i, event in enumerate(events, 1):
            label = f"{cid} 第 {i} 步"
            linked.add(event.get("key"))
            if event.get("key") not in topics:
                errors.append(f"{label} 未关联本篇知识点")
            if not re.fullmatch("[1-4]{2}", event.get("lane", "")) or not all(
                    text(event.get(k)) for k in ("action", "detail")):
                errors.append(f"{label} 流程列号或动作说明无效")
            paths = event.get("paths")
            if not isinstance(paths, list) or not paths:
                errors.append(f"{label} 缺路径")
                continue
            for route in paths:
                points = route.removeprefix("!")
                if (not points or not set(points) <= graph.keys()
                        or any(a == b for a, b in zip(points, points[1:]))):
                    errors.append(f"{label} 路径无效 {route!r}")
                used.update(points)
        if topics - linked:
            errors.append(f"{cid} 无图解步骤的知识点 {sorted(topics - linked)}")
        if graph.keys() - used:
            errors.append(f"{cid} 未使用组件 {sorted(graph.keys() - used)}")
        papers.append(dict(id=cid, topics=len(topics), components=len(graph), steps=len(events)))
    if not papers:
        errors.append("未找到 Exam 论文图解")
    if before:
        for old in before["chapters"]:
            if not old.get("diagrams"):
                continue
            cid = old["id"]
            for step, topic in index_steps(old, errors, legacy=True).items():
                if current.get(cid, {}).get(step) != topic:
                    errors.append(f"{cid} 旧步骤 ID {step} 丢失或更换关联 {topic}")
    return papers, errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reader", type=Path)
    parser.add_argument("--before", type=Path, help="previous Exam HTML or JSON")
    parser.add_argument("--outline", action="store_true", help="include counts for each paper")
    args = parser.parse_args()
    try:
        papers, errors = audit(load(args.reader), load(args.before) if args.before else None)
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as exc:
        print(f"无法读取图解数据 {exc}", file=sys.stderr)
        return 2
    report = {k: sum(p[k] for p in papers) for k in ("topics", "components", "steps")}
    report.update(papers=len(papers), errors=errors)
    if args.outline:
        report["outline"] = papers
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return int(bool(errors))


if __name__ == "__main__":
    raise SystemExit(main())
