"""Check Exam diagram coverage and reading-position compatibility without running HTML."""
import argparse
import json
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit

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


def pdf_pages(root, source):
    """Only open local PDF files expressly covered by the supplied course root."""
    if not text(source):
        raise ValueError("缺少原文 PDF 路径")
    url = urlsplit(source)
    path = Path(unquote(url.path))
    if url.scheme or url.netloc or path.is_absolute() or ".." in path.parts:
        raise ValueError("原文须使用课程目录内的相对路径")
    file = (root / path).resolve()
    if not file.is_relative_to(root) or file.suffix.lower() != ".pdf" or not file.is_file():
        raise ValueError(f"原文 PDF 缺失或超出课程目录 {source}")
    import pymupdf
    with pymupdf.open(file) as doc:
        if not doc.is_pdf or doc.needs_pass:
            raise ValueError("文件不是可读取的 PDF")
        return len(doc)


def review_steps(chapter):
    """Expand the rendered order and endpoints for comparison with the original paper."""
    diagram = chapter["diagrams"]
    actors, graph = diagram["actors"], diagram["graph"]
    steps = []
    for i, event in enumerate(diagram["events"], 1):
        paths = [dict(control=p.startswith("!"), nodes=[graph[k]["name"] for k in p.removeprefix("!")])
                 for p in event["paths"]]
        steps.append(dict(order=i, id=event["id"], topic=event["key"], action=event["action"],
                          page=event.get("page"), end=event.get("end"),
                          lane=[actors[int(k)-1] for k in event["lane"]],
                          paths=paths, detail=event["detail"]))
    return dict(id=chapter["id"], pdf=chapter.get("pdf"), components=graph, steps=steps)


def audit(data, before=None, *, pages=False, pdf_root=None):
    errors, papers, current = [], [], {}
    if pdf_root is not None:
        pdf_root = pdf_root.resolve()
        if not pdf_root.is_dir():
            raise ValueError("找不到课程目录")
    # Keep pre-citation readers usable, but catch missing citations in mixed or upgraded data.
    check_pages = pages or pdf_root is not None or any(
        "page" in event or "end" in event
        for version in (data, before) if version
        for chapter in version["chapters"]
        for event in (chapter.get("diagrams") or {}).get("events", []))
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
        limit = chapter.get("pages")
        if check_pages and (type(limit) is not int or limit < 1):
            errors.append(f"{cid} 缺少有效的论文总页数")
            limit = 0
        if pdf_root is not None:
            try:
                actual = pdf_pages(pdf_root, chapter.get("pdf"))
            except (OSError, RuntimeError, ValueError) as exc:
                errors.append(f"{cid} 原文读取失败 {exc}")
            else:
                if actual != limit:
                    errors.append(f"{cid} 登记页数 {limit} 与 PDF 实际页数 {actual} 不符")
                limit = actual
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
            if check_pages:
                page, end = event.get("page"), event.get("end")
                if type(page) is not int or type(end) is not int or not 1 <= page <= end <= limit:
                    errors.append(f"{label} 原文页码缺失或无效 {page}–{end}")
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
    parser.add_argument("--pages", action="store_true", help="require step citations even in legacy data")
    parser.add_argument("--pdf-root", type=Path, help="course root for checking local PDFs with PyMuPDF")
    parser.add_argument("--review", metavar="ID", help="show one paper's steps, named paths and citations in display order")
    args = parser.parse_args()
    try:
        data = load(args.reader)
        papers, errors = audit(data, load(args.before) if args.before else None,
                               pages=args.pages, pdf_root=args.pdf_root)
    except (ImportError, OSError, ValueError, KeyError, TypeError, AttributeError) as exc:
        print(f"无法读取图解数据 {exc}", file=sys.stderr)
        return 2
    report = {k: sum(p[k] for p in papers) for k in ("topics", "components", "steps")}
    report.update(papers=len(papers), errors=errors)
    if args.outline:
        report["outline"] = papers
    if args.review:
        chapter = next((c for c in data["chapters"] if c.get("id") == args.review and c.get("diagrams")), None)
        if chapter is None:
            errors.append(f"未找到论文图解 {args.review}")
        else:
            try:
                report["review"] = review_steps(chapter)
            except (KeyError, TypeError, AttributeError, IndexError, ValueError):
                errors.append(f"{args.review} 无法展开图解，请先修复结构错误")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return int(bool(errors))


if __name__ == "__main__":
    raise SystemExit(main())
