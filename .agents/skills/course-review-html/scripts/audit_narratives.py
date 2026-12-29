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


def audit(data, before=None, lessons=False, phrases=False):
    problems, rows, identity = [], [], {}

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
        if phrases:
            check_phrases(chapter, note)
        if lessons:
            overview = chapter.get("overview")
            evidence = chapter.get("evidence") or {}
            if not isinstance(overview, str) or not overview.strip():
                note(f"{cid} 缺概览")
            first, end = evidence.get("page"), evidence.get("end")
            paras = evidence.get("paragraphs")
            if not (type(first) is int and type(end) is int and 1 <= first <= end <= chapter["pages"]
                    and all(isinstance(evidence.get(k), str) and evidence[k].strip()
                            for k in ("section", "title"))
                    and isinstance(paras, list) and paras and all(isinstance(p, str) and p.strip() for p in paras)):
                note(f"{cid} 缺实验或架构依据，或引用页越界")
        lookup = {t["id"]: t for t in topics}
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
            if not (type(p) is int and type(end) is int and 1 <= p <= end <= chapter["pages"]):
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
    parser.add_argument("--before", type=Path)
    parser.add_argument("--lessons", action="store_true", help="check overview, grouping and evidence sections")
    parser.add_argument("--phrases", action="store_true", help="flag question-style learning headings and mismatched titles")
    parser.add_argument("--outline", action="store_true", help="print source order and citations")
    args = parser.parse_args()
    try:
        rows, errors = audit(load(args.reader), load(args.before) if args.before else None, args.lessons, args.phrases)
    except (KeyError, ValueError, OSError, TypeError, AttributeError) as exc:
        print(f"无法读取讲稿数据 {exc}", file=sys.stderr)
        return 2
    report = {"sections": len(rows), "errors": errors}
    if args.outline:
        report["outline"] = rows
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return int(bool(errors))


if __name__ == "__main__":
    raise SystemExit(main())
