"""Compile course data into a portable, offline review page. Python 3.11+."""
from __future__ import annotations

import argparse
import base64
import json
import os
import re
import sys
import tempfile
import xml.etree.ElementTree as ET
from collections import Counter
from html import escape
from pathlib import Path
from urllib.parse import quote

ASSETS = Path(__file__).resolve().parent.parent / "assets"
OBJECTIVE = {"单选", "多选", "判断"}
MODES = {"read", "recap", "practice", "recall"}
MATH = "http://www.w3.org/1998/Math/MathML"
ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]*")


def require(condition, msg):
    if not condition:
        raise ValueError(msg)


def fields(obj, allowed, at):
    require(isinstance(obj, dict), f"{at} 应为对象")
    extra = set(obj) - set(allowed.split())
    require(not extra, f"{at} 未知字段 {', '.join(sorted(extra))}")


def string(value, at):
    require(isinstance(value, str) and value.strip(), f"{at} 需要非空文本")
    return value


def array(value, at, optional=False):
    require(isinstance(value, list) and (optional or value), f"{at} 需要{'非空' if not optional else ''}数组")
    return value


def number(value, at, low=1):
    require(type(value) is int and value >= low, f"{at} 应为不小于 {low} 的整数")
    return value


def lines(value, at):
    for item in array(value, at):
        string(item, at)
    return value


def unique(pairs):
    result = {}
    for k, v in pairs:
        require(k not in result, f"JSON 重复字段 {k}")
        result[k] = v
    return result


def load(path):
    try:
        return json.loads(path.read_text(encoding="utf-8-sig"), object_pairs_hook=unique)
    except ValueError as e:
        raise ValueError(f"{path.name} · {e}") from e


def local(root, name, at):
    path = (root / string(name, at)).resolve()
    require(not Path(name).is_absolute() and path.is_relative_to(root) and path.is_file(),
            f"{at} 请使用课程数据目录内的相对文件 {name}")
    return path


def validate_sources(sources, root, output):
    require(isinstance(sources, dict) and sources, "请登记 sources")
    for key, src in sources.items():
        require(ID.fullmatch(key), f"无效来源 ID {key}")
        fields(src, "title unit total pdf", key)
        string(src.get("title"), key + ".title")
        string(src.setdefault("unit", "页"), key + ".unit")
        if "total" in src:
            number(src["total"], key + ".total")
        if "pdf" in src:
            pdf = local(root, src["pdf"], key + ".pdf")
            require(pdf.suffix.lower() == ".pdf" and src["unit"] == "页", f"{key} pdf 只用于按页的 PDF")
            require(output.is_relative_to(root), "使用本地 PDF 跳转时，输出须放在课程数据目录内")
            src["pdf"] = quote(Path(os.path.relpath(pdf, output.parent)).as_posix(), safe="/")


def validate_refs(refs, sources, key):
    for ref in array(refs, key + ".refs"):
        require(isinstance(ref, list) and len(ref) in (2, 3) and isinstance(ref[0], str)
                and ref[0] in sources, f"{key} 无效来源 {ref}")
        if isinstance(ref[1], str):
            require(len(ref) == 2 and ref[1].strip() and not ref[1].isdigit(),
                    f"{key} 数字页码请用整数，文字位置请填完整小节 {ref}")
        else:
            start = number(ref[1], key)
            end = number(ref[-1], key, start)
            require(end <= sources[ref[0]].get("total", end), f"{key} 位置越界 {ref}")


def mathml(tex, key):
    try:
        from latex2mathml.converter import convert
    except ImportError as e:
        raise ValueError(f"{key} 需要 latex2mathml，或改用可直接阅读的 formula 文本") from e
    node = ET.fromstring(convert(tex, display="block"))
    # Allow only presentational MathML, never document links, styles or embedded HTML.
    for element in node.iter():
        require(element.tag.startswith("{" + MATH + "}m") and
                element.tag.split("}")[1] not in ("mglyph", "maction"), f"{key} 不支持该数学元素")
        for attr in list(element.attrib):
            if attr not in {"display", "mathvariant", "stretchy", "fence", "separator", "accent",
                            "accentunder", "columnalign", "rowalign", "linethickness", "scriptlevel",
                            "width", "height", "depth", "lspace", "rspace", "largeop", "movablelimits"}:
                del element.attrib[attr]
    ET.register_namespace("", MATH)
    return ET.tostring(node, encoding="unicode", short_empty_elements=False)


def validate_blocks(blocks, root, key):
    for i, b in enumerate(array(blocks, key + ".blocks", True), 1):
        at = f"{key} 内容块 {i}"
        if isinstance(b, str):
            string(b, at)
            continue
        fields(b, "caption table steps code formula latex image", at)
        keys = set(b) - {"caption"}
        require(len(keys) == 1, f"{at} 每块只放一种内容")
        kind = keys.pop()
        value = b[kind]
        if "caption" in b or kind == "image":
            string(b.get("caption"), at + ".caption")
        if kind == "table":
            rows = array(value, at)
            lines(rows[0], at)
            require(len(rows) >= 2 and all(isinstance(row, list) and len(row) == len(rows[0]) and
                    all(isinstance(cell, str) for cell in row) for row in rows[1:]), f"{at} 表格列数或文本有误")
        elif kind == "steps":
            lines(value, at)
        elif kind == "image":
            file = local(root, value, at)
            data = file.read_bytes()
            ext = file.suffix.lower().lstrip(".").replace("jpg", "jpeg")
            magic = {"png": b"\x89PNG\r\n\x1a\n", "jpeg": b"\xff\xd8\xff", "webp": b"RIFF", "gif": b"GIF8"}
            require(ext in magic and data.startswith(magic[ext]) and
                    (ext != "webp" or data[8:12] == b"WEBP"), f"{at} 需要有效的 PNG/JPEG/WebP/GIF 文件")
            b[kind] = f"data:image/{ext};base64," + base64.b64encode(data).decode("ascii")
        else:
            string(value, at)
            if kind == "latex":
                b["mathml"] = mathml(value, at)

def identify(record, seen, parent):
    key = string(record.get("id"), parent + ".id")
    require(ID.fullmatch(key) and key not in seen and (parent == "课程" or key != "favorites"),
            f"{parent} 重复、保留或不合法的 ID {key}")
    seen.add(key)
    return key


def validate_question(q, seen, root, sources, tid):
    fields(q, "id type origin prompt options answer why refs note given solution", tid + ".questions")
    key = identify(q, seen, tid)
    kind = string(q.get("type"), key + ".type")
    string(q.get("origin"), key + ".origin")
    string(q.get("prompt"), key + ".prompt")
    if "note" in q or kind == "待核实":
        string(q.get("note"), key + ".note")
    if "refs" in q:
        validate_refs(q["refs"], sources, key)
    for part in ("given", "solution"):
        validate_blocks(q.get(part, []), root, key + "." + part)
    if kind == "判断":
        q.setdefault("options", ["正确", "错误"])
    if "options" in q:
        opts = lines(q["options"], key + ".options")
        require(len(opts) <= 26, key + " 选项超过 A–Z")
        if kind != "待核实":
            require(kind in OBJECTIVE, f"{key} 自动核对仅支持单选、多选、判断")
            require(len(opts) >= 2 and len({s.strip() for s in opts}) == len(opts), key + " 选项不足或重复")
            require(kind != "判断" or len(opts) == 2, key + " 判断题需要两个选项")
    if kind == "待核实":
        require(not any(k in q for k in ("answer", "why", "solution")), key + " 待核实题不能附判定")
        return
    answer = string(q.get("answer"), key + ".answer")
    if kind in OBJECTIVE:
        require("options" in q, key + " 缺少选项")
        require(all("A" <= a < chr(65 + len(q["options"])) for a in answer) and
                answer == "".join(sorted(set(answer))) and
                (len(answer) >= 2 if kind == "多选" else len(answer) == 1), key + " 答案与题型或选项不符")
        why = q.get("why")
        if isinstance(why, dict):
            labels = set("ABCDEFGHIJKLMNOPQRSTUVWXYZ"[:len(q["options"])])
            require(why.keys() == labels, key + " 解析应逐一对应选项")
            for label, reason in why.items():
                string(reason, f"{key}.why.{label}")
            require(len({s.strip() for s in why.values()}) == len(labels), key + " 选项解析重复")
        else:
            string(why, key + ".why")  # Legacy paragraph.
    elif "why" in q:
        string(q["why"], key + ".why")


def check_requirements(checks, units, topics, bank):
    fields(checks, "units topics steps questions", "checks")
    if "units" in checks:
        require(lines(checks["units"], "checks.units") == [u["id"] for u in units],
                "单元或顺序与 checks.units 不一致")
    if "topics" in checks:
        missing = set(lines(checks["topics"], "checks.topics")) - topics
        require(not missing, f"缺要求的知识点 {sorted(missing)}")
    steps = checks.get("steps", {})
    require(isinstance(steps, dict), "checks.steps 需要按单元 ID 记录步数")
    counts = {u["id"]: len(u.get("trace", [])) for u in units}
    for key, expected in steps.items():
        require(counts.get(key) == number(expected, key, 0), f"{key} 流程步骤应为 {expected}，得到 {counts.get(key)}")
    for rule in array(checks.get("questions", []), "checks.questions", True):
        fields(rule, "unit topic type origin count", "checks.questions")
        for k in rule.keys() - {"count"}:
            string(rule[k], "checks.questions." + k)
        require("unit" not in rule or rule["unit"] in counts, f"题量规则单元不存在 {rule}")
        require("topic" not in rule or rule["topic"] in topics, f"题量规则知识点不存在 {rule}")
        n = sum(all(q[k] == rule[k] for k in rule if k != "count") for q in bank)
        require(n == number(rule.get("count"), "count", 0), f"题量要求 {rule}，实际 {n}")


def validate(course, root, output):
    fields(course, "id title scope start sources units checks", "课程")
    identify(course, set(), "课程")
    string(course.get("title"), "课程标题")
    if "scope" in course:
        string(course["scope"], "scope")
    start = course.setdefault("start", "read")
    require(isinstance(start, str) and start in MODES, "start 应为 read / recap / practice / recall")
    validate_sources(course.get("sources"), root, output)
    seen, topics, bank = set(), set(), []
    units = array(course.get("units"), "units")
    cues = briefs = 0
    for i, u in enumerate(units):
        if isinstance(u, str):
            units[i] = u = load(local(root, u, "units"))
        fields(u, "id title group case summary topics trace roles", f"单元 {i+1}")
        uid = identify(u, seen, "单元")
        for attr in ("title", "group", "case", "summary"):
            if attr in u or attr == "title":
                string(u.get(attr), uid + "." + attr)
        members = set()
        for t in array(u.get("topics"), uid + ".topics"):
            fields(t, "id title kind brief refs blocks cue key questions", uid)
            tid = identify(t, seen, uid)
            members.add(tid)
            topics.add(tid)
            for attr in ("title", "kind", "brief"):
                if attr in t or attr != "brief" or not t.get("questions"):
                    string(t.get(attr), tid + "." + attr)
            validate_refs(t.get("refs"), course["sources"], tid)
            briefs += int("brief" in t)
            validate_blocks(t.get("blocks", []), root, tid)
            if "cue" in t or "key" in t:
                string(t.get("cue"), tid + ".cue")
                string(t.get("key"), tid + ".key")
                cues += 1
            for q in array(t.get("questions", []), tid + ".questions", True):
                validate_question(q, seen, root, course["sources"], tid)
                bank.append({"unit": uid, "topic": tid, "type": q["type"], "origin": q["origin"]})
        trace = array(u.get("trace", []), uid + ".trace", True)
        actors, steps = set(), set()
        for event in trace:
            fields(event, "id topic from to action detail feedback", uid + ".trace")
            if "id" in event:
                identify(event, steps, uid + ".trace")
            for attr in ("topic", "from", "to", "action", "detail"):
                string(event.get(attr), uid + ".trace." + attr)
            actors.update((event["from"], event["to"]))
            require(event["topic"] in members, f"{uid} 流程引用的知识点不在本单元 {event['topic']}")
            require(type(event.get("feedback", False)) is bool, uid + " feedback 需为布尔值")
        require(not steps or len(steps) == len(trace), f"{uid} 流程的步骤 ID 需全部提供或全部省略")
        if "roles" in u:
            roles = u["roles"]
            require(isinstance(roles, dict) and actors and roles.keys() == actors,
                    f"{uid} roles 应覆盖流程中的全部参与方 {sorted(actors)}")
            for name, role in roles.items():
                string(role, uid + ".roles." + name)
    require(start != "practice" or bank, "练习入口需要题目")
    require(start != "recap" or briefs, "速记入口需要 brief")
    require(start != "recall" or cues, "复述入口需要 cue 和 key")
    check_requirements(course.pop("checks", {}), units, topics, bank)
    print(f"{len(units)} 单元 · {len(topics)} 知识点 · {cues} 复述 · {len(bank)} 题")
    if bank:
        for k in ("type", "origin"):
            print(" / ".join(f"{name} {n}" for name, n in Counter(q[k] for q in bank).items()))


def render(course):
    data = json.dumps(course, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    parts = {"DATA": data, "TITLE": escape(course["title"]), "COURSE": course["id"]}
    for field, name in (("STYLE", "reader.css"), ("SCRIPT", "reader.js")):
        parts[field] = (ASSETS / name).read_text(encoding="utf-8")
    template = (ASSETS / "reader.html").read_text(encoding="utf-8")
    for key in parts:
        require(template.count("{{" + key + "}}") == 1, f"模板标记 {key} 异常")
    return re.sub(r"{{([A-Z]+)}}", lambda match: parts[match[1]], template).encode("utf-8")


def publish(output, content, course_id, check):
    if output.exists():
        previous = output.read_bytes()
        if previous == content:
            return "已核对" if check else "内容未变化"
        require(not check, "HTML 与源数据或模板不一致，请先重建")
        marker = f'<!-- course-review-html {course_id} -->'.encode()
        require(marker in previous[:len(marker)+40], "目标已有其他文件，请用新路径，或确认原页面及课程 ID")
    require(not check, "找不到待核对的 HTML")
    output.parent.mkdir(parents=True, exist_ok=True)
    temp = None
    try:
        with tempfile.NamedTemporaryFile(dir=output.parent, delete=False) as f:
            temp = Path(f.name)
            f.write(content)
        temp.replace(output)
    finally:
        if temp is not None:
            temp.unlink(missing_ok=True)
    return "生成完成"


def main():
    parser = argparse.ArgumentParser(description="校验课程内容并构建单文件复习 HTML")
    parser.add_argument("source", type=Path, help="课程 JSON 源文件")
    parser.add_argument("-o", "--out", type=Path, help="默认在课程 JSON 同目录生成 index.html")
    action = parser.add_mutually_exclusive_group()
    action.add_argument("--check", action="store_true", help="只读核对 HTML 是否与源数据和模板一致")
    action.add_argument("--validate", action="store_true", help="只校验课程数据")
    args = parser.parse_args()
    try:
        source = args.source.resolve()
        output = (args.out or source.with_name("index.html")).resolve()
        require(output.suffix.lower() == ".html" and output != source, "目标需为独立 .html 文件")
        course = load(source)
        validate(course, source.parent, output)
        if not args.validate:
            data = render(course)
            result = publish(output, data, course["id"], args.check)
            print(f"{result} · {len(data):,} 字节 · {output}")
    except (ValueError, OSError, ET.ParseError) as e:
        print(f"未生成或未通过 · {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
