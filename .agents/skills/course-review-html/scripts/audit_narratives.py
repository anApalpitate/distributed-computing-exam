"""Audit an Exam reader or a chapter JSON export without executing page code."""
import argparse
from collections import Counter
import json
from pathlib import Path
import sys

from audit_bank import load


def audit(data, before=None):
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
    parser.add_argument("--outline", action="store_true", help="print source order and citations")
    args = parser.parse_args()
    try:
        rows, errors = audit(load(args.reader), load(args.before) if args.before else None)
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
