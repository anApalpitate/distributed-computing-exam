"""Peer review material shared by the Markdown and offline readers."""
import json
import re
from html import escape
from pathlib import Path

BASE = Path(__file__).resolve().parents[1]


def glossary():
    source = (BASE / "notes/术语表.md").read_text("utf8")
    rows = re.findall(r"^\| ([^|\n]+) \| ([^|\n]+) \|$", source, re.M)
    rows = [(k, v) for k, v in rows if k not in ("术语", "---")]
    if len(rows) != 100 or len(dict(rows)) != 100:
        raise ValueError("术语表缺项或重复")
    return dict(rows)


def load(name, topics):
    n = name[:2]
    src = json.loads((BASE / "supplement" / f"{n}.json").read_text("utf8"))
    if src["file"] != name or len(src["tutorial"]) != 6 or len(src["points"]) != 8:
        raise ValueError(name + " 补充讲解不完整")
    questions = src["questions"]
    size = 14 if int(n) <= 14 else 13
    ids = {q["id"] for q in questions}
    if (len(questions) != 2 * size or len(ids) != len(questions)
            or len(set(src["related"])) != 7 or not set(src["related"]) <= ids):
        raise ValueError(name + " 补充题缺失或重复")
    for q in questions:
        if not (re.fullmatch(n + r"-s\d{3}", q["id"]) and q["topic"] in topics
                and q["stem"] and len(q["options"]) == len(set(q["options"])) == 4
                and all(q["options"]) and q["answer"] in list("ABCD")
                and len(q["evidence"]) == 3 and q["evidence"][1].strip()
                and (int(q["id"][-3:]) <= 300 or q["why"].strip())):
            raise ValueError(q["id"] + " 补充题、选项或依据异常")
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
        why = f'<p>{escape(q["why"])}</p>' if q["why"] else ""
        topics[target]["questions"].append(dict(
            id=key, name=q["stem"], num="补" + key[-3:], source="peer",
            choices=dict(zip("ABCD", q["options"])), correct=q["answer"],
            analysis=why + evidence(q),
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
        f'<details>\n<summary>从例子开始 · {data["title"]}</summary>',
        data["path"],
        *[f"**{title}**　{body}" for title, body in data["tutorial"]],
        "</details>",
        f'<details>\n<summary>概念与易混点 · {data["ask"]}</summary>',
        data["lead"],
        *[f"**{title}**　{body}" for title, body in data["points"]],
        "</details>",
        f'<details>\n<summary>自测 · {data["check"][0]}</summary>',
        data["check"][1], "</details>",
        "对照练习　" + " · ".join(f"[补{k[-3:]}](#{k})" for k in data["related"]),
    ]
    practice = [
        '<a id="peer"></a>\n\n## 同学补充题',
        "按知识点分组。补 001–300 为基础题，补 301–600 为应用与细节题。英文摘录标出查证线索，计算题中的假设数据仅用于练习。",
    ]
    for topic, block in topics.items():
        group = [q for q in rows.values() if q["topic"] == topic]
        if not group:
            continue
        practice.append(block.splitlines()[0] + f"　[回看原理](#{topic})")
        for q in group:
            key = q["id"]
            options = "\n".join(f"- {letter}. {value}" for letter, value in zip("ABCD", q["options"]))
            practice.extend([
                f'<a id="{key}"></a>\n\n**补{key[-3:]}　{q["stem"]}**', options,
                "<details>\n<summary>核对答案与原文</summary>",
                f'**答案 {q["answer"]}**　{q["why"]}'.rstrip(), evidence(q),
                f'{ref(q["page"])} · [回看原理](#{topic}) · [返回本题](#{key})', "</details>",
            ])
    return "\n\n".join(intro), "\n\n".join(practice)
