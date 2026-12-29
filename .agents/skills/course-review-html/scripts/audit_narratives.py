"""Audit an Exam reader or a chapter JSON export without executing page code."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import sys

from audit_bank import load


def check_phrases(chapter, note):
    """Inspect learning headings only. Stems, recall prompts and body text may ask questions."""
    def check(key, title):
        if title and re.search(r"[?？。]|为什么|怎么|如何|怎样|什么|哪些|是否|能否|[吗呢]$", title):
            note(f"{key} 请复核短语标题 {title}")

    cid = chapter["id"]
    for field in ("headline", "caseTitle"):
        check(f"{cid} {field}", chapter.get(field))
    check(f"{cid} 证据", (chapter.get("evidence") or {}).get("title"))
    primer = chapter.get("primer") or {}
    check(f"{cid} 补充讲解", primer.get("title"))
    for field in ("tutorial", "points"):
        for title, _ in primer.get(field, []):
            check(f"{cid} {field}", title)
    for topic in chapter["topics"]:
        key = topic["id"]
        story = topic.get("story") or {}
        check(key, story.get("title"))
        check(key + " 案例", topic.get("label"))
        check(key + " 插图", topic.get("figure"))
        if topic.get("name") != story.get("title"):
            note(f"{key} 笔记与讲稿标题不一致")
        for paragraph in story.get("paragraphs") or []:
            for title in re.findall(r"^####\s+(.+)$", paragraph, re.M):
                check(key + " 小标题", title)


def review_paper(chapter, visuals=None):
    """Group prompts for human comparison by reading order, not diagram order."""
    topics = {t["id"]: t for t in chapter["topics"]}
    events = (chapter.get("diagrams") or {}).get("events", [])
    sections = []
    for key in chapter["order"]:
        topic = topics[key]
        story = topic["story"]
        sections.append(dict(
            id=key, title=story["title"], section=story["section"],
            page=story["page"], end=story["end"], paragraphs=story["paragraphs"],
            actions=[{k: e.get(k) for k in ("id", "action", "detail", "page", "end")}
                     for e in events if e.get("key") == key],
            questions=[dict(id=q["id"], stem=q.get("name")) for q in topic.get("questions", [])],
        ))
    keys = [*chapter["order"], chapter["id"] + "-evidence"]
    return dict(id=chapter["id"], title=chapter.get("title"), headline=chapter.get("headline"),
                pdf=chapter.get("pdf"), overview=chapter.get("overview"),
                sections=sections, evidence=chapter.get("evidence"),
                visuals={k: visuals[k] for k in keys if visuals and k in visuals})


def reading_changes(chapter, visuals, before):
    """Return changed prior material alongside the full current review, keyed by stable ID."""
    old = next((c for c in before["chapters"] if c["id"] == chapter["id"]), None)
    if not old or not old.get("order"):
        return {"available": False}

    def parts(c, charts):
        items = {k: c.get(k) for k in ("title", "headline", "overview", "order")}
        topics = {t["id"]: t.get("story") for t in c["topics"]}
        for key in c["order"]:
            items[key] = topics.get(key)
        items[c["id"] + "-evidence"] = c.get("evidence")
        for key in [*c["order"], c["id"] + "-evidence"]:
            if key in charts:
                items["visual:" + key] = charts[key]
        return items

    prior = parts(old, before.get("visuals") or {})
    current = parts(chapter, visuals or {})
    return dict(available=True,
                added=[k for k in current if k not in prior],
                removed=[k for k in prior if k not in current],
                previous={k: v for k, v in prior.items() if k not in current or current[k] != v})


def check_cross_references(key, section, limit, note):
    # Exam puts secondary physical pages in the section label, outside page/end.
    for start, end in re.findall(r"另见第\s*(\d+)(?:\s*[-–—]\s*(\d+))?\s*页", section or ""):
        if not 1 <= int(start) <= int(end or start) <= limit:
            note(f"{key} 另见页码越界 {start}–{end or start}")


def audit(data, before=None, lessons=False, phrases=False, *, pdf_root=None):
    problems, rows, identity = [], [], {}
    if pdf_root is not None:
        from audit_diagrams import pdf_pages
        pdf_root = pdf_root.resolve()
        if not pdf_root.is_dir():
            raise ValueError("找不到课程目录")

    def note(message):
        problems.append(message)

    def register(key, parent):
        if not isinstance(key, str) or not key.strip() or key in identity:
            note(f"{key} 重号或空编号")
        identity[key] = parent

    for chapter in data["chapters"]:
        cid = chapter["id"]
        register(cid, None)
        topics = chapter["topics"]
        for topic in topics:
            register(topic["id"], cid)
            for q in topic.get("questions", []):
                register(q["id"], topic["id"])
        if not (chapter.get("file") or "order" in chapter or "pages" in chapter):
            continue
        limit = chapter.get("pages")
        if type(limit) is not int or limit < 1:
            note(f"{cid} 缺少有效的论文总页数")
            limit = 0
        if pdf_root is not None:
            try:
                actual = pdf_pages(pdf_root, chapter.get("pdf"))
            except (OSError, RuntimeError, ValueError) as exc:
                note(f"{cid} 原文读取失败 {exc}")
            else:
                if actual != limit:
                    note(f"{cid} 登记页数 {limit} 与 PDF 实际页数 {actual} 不符")
                limit = actual
        if phrases:
            check_phrases(chapter, note)
        if lessons or pdf_root is not None:
            overview = chapter.get("overview")
            evidence = chapter.get("evidence") or {}
            if not isinstance(overview, str) or not overview.strip():
                note(f"{cid} 缺概览")
            first, end = evidence.get("page"), evidence.get("end")
            paras = evidence.get("paragraphs")
            check_cross_references(cid + " 篇末", evidence.get("section"), limit, note)
            if not (type(first) is int and type(end) is int and 1 <= first <= end <= limit
                    and all(isinstance(evidence.get(k), str) and evidence[k].strip()
                            for k in ("section", "title"))
                    and isinstance(paras, list) and paras and all(isinstance(p, str) and p.strip() for p in paras)):
                note(f"{cid} 缺实验或架构依据，或引用页越界")
        lookup = {t["id"]: t for t in topics}
        for key in [*lookup, cid + "-evidence"]:
            if key not in data.get("visuals", {}):
                continue
            # Inline diagrams may cite a different physical page than the surrounding prose.
            pages = data["visuals"][key].get("pages")
            match = re.fullmatch(r"(\d+)(?:–(\d+))?", pages) if isinstance(pages, str) else None
            if not match or not 1 <= int(match[1]) <= int(match[2] or match[1]) <= limit:
                note(f"{key} 文内图表页码缺失或越界 {pages}")
        order = chapter.get("order", [])
        if not order or Counter(order) != Counter(lookup.keys()):
            note(f"{cid} 文章顺序与知识点不匹配")
            continue
        if not chapter.get("headline", "").strip():
            note(f"{cid} 缺文章副标题")
        last = 0
        for key in order:
            story = lookup[key].get("story", {})
            if lessons and (story.get('level') not in (2, 3) or (key == order[0] and story['level'] != 2)):
                note(f'{key} 正文章节层级错误')
            p, end = story.get("page"), story.get("end")
            paragraphs = story.get("paragraphs")
            check_cross_references(key, story.get("section"), limit, note)
            if not (type(p) is int and type(end) is int and 1 <= p <= end <= limit):
                note(f"{key} 页码越界")
            elif p < last:
                note(f"{key} 起始页倒序，请核对原文")
            else:
                last = p
            if not (isinstance(paragraphs, list) and paragraphs and
                    all(isinstance(s, str) and s.strip() for s in paragraphs)
                    and all(story.get(k, "").strip() for k in ("section", "title"))):
                note(f"{key} 缺节号、标题或正文")
            rows.append(dict(id=key, page=p, end=end, section=story.get("section"),
                             title=story.get("title")))
    if not rows:
        note("没有找到带文章顺序的论文")
    if before:
        for c in before["chapters"]:
            for t in c["topics"]:
                if identity.get(t["id"]) != c["id"]:
                    note(t["id"] + " 旧知识点丢失或换篇")
                for q in t.get("questions", []):
                    if identity.get(q["id"]) != t["id"]:
                        note(q["id"] + " 旧题丢失或更换关联")
    return rows, problems


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reader", type=Path)
    parser.add_argument("--before", type=Path, help="check previous IDs and, with --review, show changed prior material")
    parser.add_argument("--lessons", action="store_true", help="check overview, grouping and evidence sections")
    parser.add_argument("--phrases", action="store_true", help="flag question-style learning headings and mismatched titles")
    parser.add_argument("--outline", action="store_true", help="print source order and citations")
    parser.add_argument("--pdf-root", type=Path, help="check local PDF page counts and citation bounds with PyMuPDF")
    parser.add_argument("--review", metavar="ID", help="show one paper's text, sources, inline visuals, diagram actions and question stems")
    args = parser.parse_args()
    try:
        data = load(args.reader)
        before = load(args.before) if args.before else None
        rows, errors = audit(data, before,
                             args.lessons, args.phrases, pdf_root=args.pdf_root)
    except (ImportError, KeyError, ValueError, OSError, TypeError, AttributeError) as exc:
        print(f"无法读取讲稿数据 {exc}", file=sys.stderr)
        return 2
    report = {"sections": len(rows), "errors": errors}
    if args.outline:
        report["outline"] = rows
    if args.review is not None:
        chapter = next((c for c in data["chapters"] if c["id"] == args.review and c.get("order")), None)
        if chapter is None:
            errors.append(f"未找到论文正文 {args.review}")
        else:
            try:
                report["review"] = review_paper(chapter, data.get("visuals"))
                if before is not None:
                    report["comparison"] = reading_changes(chapter, data.get("visuals"), before)
            except (KeyError, TypeError, AttributeError):
                errors.append(f"{args.review} 无法展开正文，请先修复结构错误")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return int(bool(errors))


if __name__ == "__main__":
    raise SystemExit(main())
