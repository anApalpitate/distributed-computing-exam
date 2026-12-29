"""Peer review material shared by the Markdown and offline readers."""
import json
import re
from html import escape
from pathlib import Path

BASE = Path(__file__).resolve().parents[1]


def glossary():
    source = (BASE / "notes/术语表.md").read_text("utf8")
    basic, _, papers = source.partition("\n## 论文术语\n")
    rows = []
    for section, size in ((basic, 100), (papers, 75)):
        pairs = re.findall(r"^\| ([^|\n]+) \| ([^|\n]+) \|$", section, re.M)
        terms = [(k, v) for k, v in pairs if k not in ("术语", "---")]
        if len(terms) != size:
            raise ValueError(f"术语表应有 {size} 条，实际 {len(terms)} 条")
        rows.extend(terms)
    if len(dict(rows)) != len(rows):
        raise ValueError("术语表缺项或重复")
    return dict(rows)


def reason_lines(why, correct):
    return "\n".join([f"**{correct}** {why[correct]}"] +
                     [f"- **{k}** {why[k]}" for k in "ABCD" if k != correct])


def load(name, topics):
    n = name[:2]
    src = json.loads((BASE / "supplement" / f"{n}.json").read_text("utf8"))
    # Only the distributed-computing section of the two-course source is used.
    # Reject unexpected sections before copying any primer fields into the reader.
    fields = {"file", "overview", "title", "path", "tutorial", "ask", "lead",
              "points", "check", "page", "related", "questions"}
    if set(src) != fields:
        raise ValueError(name + " 补充资料字段异常 " + str(sorted(set(src) ^ fields)))
    if src["file"] != name or len(src["tutorial"]) != 6 or len(src["points"]) != 8:
        raise ValueError(name + " 补充讲解不完整")
    questions = src["questions"]
    ids = {q["id"] for q in questions}
    if (len(questions) != 4 or len(ids) != 4 or len(src["related"]) != 4
            or set(src["related"]) != ids):
        raise ValueError(name + " 补充题缺失或重复")
    for q in questions:
        if re.search(r"软件安全|零日漏洞|零日攻击|缓冲区溢出攻击|跨站脚本攻击|SQL\s*注入", q["stem"], re.I):
            raise ValueError(f"{name} {q['id']} 疑似其他课程题目，请复核来源")
        if not (re.fullmatch(n + r"-s\d{3}", q["id"]) and q["topic"] in topics
                and q["stem"] and len(q["options"]) == len(set(q["options"])) == 4
                and all(q["options"]) and q["answer"] in list("ABCD")
                and len(q["evidence"]) == 3 and q["evidence"][1].strip()
                and 1 <= int(q["id"][-3:]) <= 600 and isinstance(q["why"], dict)
                and set(q["why"]) == set("ABCD")
                and all(isinstance(v, str) and re.search("[一-鿿]", v) for v in q["why"].values())):
            raise ValueError(q["id"] + " 补充题、选项或依据异常")
    if sum(int(k[-3:]) <= 300 for k in ids) != 2:
        raise ValueError(name + " 每篇需两道基础题和两道应用题")
    return src


def evidence(q):
    left, key, right = map(escape, q["evidence"])
    return f'<p lang="en">{left}<strong>{key}</strong>{right}</p>'


def attach(chapter):
    topics = {t["id"]: t for t in chapter["topics"]}
    data = load(chapter["file"], topics)
    chapter["primer"] = data
    questions = data.pop("questions")
    if any(not 1 <= row["page"] <= chapter["pages"] for row in [data, *questions]):
        raise ValueError(chapter["file"] + " 补充资料页码异常")
    for q in questions:
        page, target, key = q["page"], q["topic"], q["id"]
        topics[target]["questions"].append(dict(
            id=key, name=q["stem"], num="补" + key[-3:], source="peer",
            choices=dict(zip("ABCD", q["options"])), correct=q["answer"],
            analysis=q["why"], evidence=evidence(q),
            ref=(f'<span data-page="{page}">原文第 {page} 页</span> · '
                 f'<a href="#{target}">回看原理</a>'),
        ))


def markdown(name, topics):
    data = load(name, topics)
    rows = {q["id"]: q for q in data["questions"]}
    def ref(page):
        return f"[原文第 {page} 页](../markdown/{name}#p{page})"

    intro = [
        '<a id="primer"></a>\n\n## 同学补充 · 入门与例题',
        f'整理自《分布式期末复习.html》。{data["overview"]} '
        f'{ref(data["page"])} · [术语表](../notes/术语表.md) · [配套补充题](#peer)',
        f'<details>\n<summary>{data["title"]}</summary>',
        data["path"],
        *[f"**{title}**　{body}" for title, body in data["tutorial"]],
        "</details>",
        '<details>\n<summary>概念与易混点</summary>',
        data["lead"],
        *[f"**{title}**　{body}" for title, body in data["points"]],
        "</details>",
        f'<details>\n<summary>自测 · {data["check"][0]}</summary>',
        data["check"][1], "</details>",
        "对照练习　" + " · ".join(f"[补{k[-3:]}](#{k})" for k in data["related"]),
    ]
    practice = [
        '<a id="peer"></a>\n\n## 同学补充题',
        "精选 2 道基础题、2 道应用题，按知识点分组。沿用原编号，跳号处为略去的题。先看中文解析，再用英文摘录核对依据。",
    ]
    for topic, block in topics.items():
        group = [q for q in rows.values() if q["topic"] == topic]
        if not group:
            continue
        practice.append(block.splitlines()[0] + f"　[回看原理](#{topic})")
        for q in group:
            key = q["id"]
            options = "\n".join(f"- {letter}. {value}" for letter, value in zip("ABCD", q["options"]))
            kind = "基础" if int(key[-3:]) <= 300 else "应用"
            practice.extend([
                f'<a id="{key}"></a>\n\n**补{key[-3:]} · {kind}　{q["stem"]}**', options,
                "<details>\n<summary>核对答案与原文</summary>",
                f'**答案 {q["answer"]}**', reason_lines(q["why"], q["answer"]), evidence(q),
                f'{ref(q["page"])} · [回看原理](#{topic}) · [返回本题](#{key})', "</details>",
            ])
    return "\n\n".join(intro), "\n\n".join(practice)
