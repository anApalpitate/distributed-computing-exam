"""Read JSON only, never run imported HTML. Compare stable IDs across builds."""
import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import re
import unicodedata


def load(file):
    raw = file.read_text(encoding="utf-8-sig")
    if raw.lstrip().startswith("{"):
        return json.loads(raw)
    found = re.findall(
        r"""<script\b(?=[^>]*\bid\s*=\s*["'](?:course|library)["'])(?=[^>]*\btype\s*=\s*["']application/json["'])[^>]*>(.*?)</script\s*>""",
        raw, re.I | re.S)
    if len(found) != 1:
        raise ValueError("需要一个 course 或 library JSON 块，其他格式请先用 --inventory 盘点")
    return json.loads(found[0])


def inventory(file):
    raw = file.read_text(encoding="utf-8-sig")
    rows = []
    decoder = json.JSONDecoder()
    # Discover literal JSON assignments in mixed-course exports, never evaluate JS.
    for m in re.finditer(r"(?:\b(?:var|let|const)\s+|,)\s*([\w$]+)\s*=\s*(?=[\[{])", raw):
        try:
            obj, _ = decoder.raw_decode(raw, m.end())
        except ValueError:
            continue
        first = obj[0] if isinstance(obj, list) and obj else None
        fields = list(first)[:16] if isinstance(first, dict) else []
        rows.append(dict(name=m[1], count=len(obj), fields=fields,
                         nested_questions=sum(len(r.get("qs", [])) for r in obj
                                              if isinstance(r, dict) and isinstance(r.get("qs"), list))))
        del obj, first
    return {"literal_candidates": rows, "scripts": len(re.findall(r"<script\b", raw, re.I)),
            "embedded_json": re.findall(r"""<script\b[^>]*\bid=["'](course|library)["']""", raw, re.I)}


def normalize(text):
    return re.sub(r"[\W_]", "", unicodedata.normalize("NFKC", text).casefold())


def scan(data, *, reasons=False, review=None):
    checked = options_checked = 0
    details = []
    units = data.get("units", data.get("chapters"))
    if not isinstance(units, list) or not units:
        raise ValueError("未找到 units 或 chapters")
    rows, seen, groups, sources = {}, set(), defaultdict(list), Counter()
    def unique(obj):
        uid = obj["id"]
        if not isinstance(uid, str) or not uid or uid in seen:
            raise ValueError(f"缺失或重复 ID {uid}")
        seen.add(uid)
        return uid
    for unit in units:
        uid = unique(unit)
        for topic in unit["topics"]:
            tid = unique(topic)
            for q in topic.get("questions", []):
                key = unique(q)
                text = q.get("prompt", q.get("name"))
                if not isinstance(text, str) or not text.strip():
                    raise ValueError(f"{key} 缺题干")
                source = q.get("origin", q.get("source", "unknown"))
                sources[source] += 1
                options = q.get("options", q.get("choices"))
                answer = q.get("correct", q.get("answer"))
                kind = q.get("type")
                if kind == "判断" and options is None:
                    options = ["正确", "错误"]
                if kind == "待核实" and answer is not None:
                    raise ValueError(f"{key} 待核实题含答案")
                why = q.get("analysis", q.get("why"))
                if (options is not None and kind != "待核实") or kind in ("单选", "多选", "判断"):
                    if not isinstance(options, (list, dict)) or len(options) < 2 or len(options) > 26:
                        raise ValueError(f"{key} 缺少有效选项")
                    labels = options if isinstance(options, dict) else "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[:len(options)]
                    if (not isinstance(answer, str) or not answer or not all(k in labels for k in answer)
                            or len(set(answer)) != len(answer)
                            or (len(answer) < 2 if kind == "多选" else len(answer) != 1)):
                        raise ValueError(f"{key} 选项与答案不匹配")
                    if reasons:
                        if not isinstance(why, dict) or set(why) != set(labels):
                            raise ValueError(f"{key} 逐项解析应覆盖 {list(labels)}")
                        if not all(isinstance(s, str) and s.strip() for s in why.values()):
                            raise ValueError(f"{key} 有空白或无效解析")
                        if len({s.strip() for s in why.values()}) != len(labels):
                            raise ValueError(f"{key} 选项解析重复")
                        checked += 1
                        options_checked += len(labels)
                groups[normalize(text)].append(key)
                rows[key] = dict(unit=uid, topic=tid, source=source, prompt=text, options=options,
                                 option_order=list(options) if isinstance(options, dict) else None,
                                 answer=answer, kind=kind, examGroup=q.get("examGroup"),
                                 refs=q.get("refs", q.get("ref", topic.get("refs"))))
                if review == uid:
                    details.append(dict(id=key, **rows[key], reasons=why, evidence=q.get("evidence"),
                                        given=q.get("given"), solution=q.get("solution"), note=q.get("note")))
    info = dict(units=len(units), questions=len(rows), by_source=sources,
                repeated_stems=[g for g in groups.values() if len(g)>1])
    if reasons:
        info.update(graded_questions=checked, option_reasons=options_checked)
    if review is not None:
        if not any(u["id"] == review for u in units):
            raise ValueError(f"找不到单元 {review}")
        info["review"] = details
    return rows, info


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("input", type=Path)
    p.add_argument("--inventory", action="store_true", help="仅列出 HTML 中疑似数据块的结构")
    p.add_argument("--before", type=Path, help="上版 HTML 或 JSON")
    p.add_argument("--expect", type=int, help="核对题量")
    p.add_argument("--strict", action="store_true", help="旧题删除、改绑、题文变化或重复题干时退出非零")
    p.add_argument("--reasons", action="store_true", help="检查当前客观题的逐项解析与实际选项是否对应")
    p.add_argument("--review", metavar="UNIT", help="按单元 ID 输出题面、参考答案、解析与依据供通读")
    args = p.parse_args()
    if args.inventory:
        if args.before or args.strict or args.expect is not None or args.reasons or args.review is not None:
            p.error("--inventory 单独使用")
        print(json.dumps(inventory(args.input), ensure_ascii=False, indent=2))
        return 0
    rows, info = scan(load(args.input), reasons=args.reasons, review=args.review)
    changed, removed = {}, []
    if args.before:
        old, _ = scan(load(args.before))
        removed = sorted(old.keys()-rows.keys())
        for key in sorted(rows.keys() & old.keys()):
            diff = [k for k,v in rows[key].items() if v != old[key][k]]
            if diff:
                changed[key] = diff
        info.update(removed=removed, added=sorted(rows.keys()-old.keys()), changed=changed)
    print(json.dumps(info, ensure_ascii=False, indent=2))
    return int((args.expect is not None and len(rows)!=args.expect) or
               (args.strict and bool(removed or changed or info["repeated_stems"])))


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (ValueError, OSError, TypeError, KeyError, AttributeError) as error:
        import sys
        print(f"无法核对题库 {error}", file=sys.stderr)
        raise SystemExit(2)
