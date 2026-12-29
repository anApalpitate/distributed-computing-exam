"""Generate the review copies from three Markdown sources, using fixed IDs."""

import html
import json
import os
import re
import sys
from pathlib import Path
from urllib.parse import unquote

from markdown_it import MarkdownIt

import supplement

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)


def read(p):
    return p.read_text(encoding="utf8")


def fail(condition, msg):
    if not condition:
        raise ValueError(msg)


def check_headings(text, source):
    """Only lesson headings are phrases. Exercises can still ask questions."""
    for heading in re.findall(r"^#{1,4} (.+)$", text, re.M):
        question = re.search(r"[，。?？]|为什么|为何|什么|如何|怎样|怎么|哪些|哪[个里种]|谁|是否|能否|有何|[吗呢]$", heading)
        fail(not question, f"{source} 标题请用简短短语：{heading}")


def sources(name):
    return [read(Path(d) / name) for d in ("notes", "questions", "answers")]


def paper_origins():
    origins = json.loads(read(ROOT / "guides/paper_origins.json"))
    expected = {p.name[:2] for p in (ROOT / "notes").glob("[0-9][0-9]-*.md")}
    fail(set(origins) == expected, "论文来源与篇目编号不符")
    for n, entry in origins.items():
        fail(set(entry) == {"year", "venue", "team"} and
             isinstance(entry["year"], int) and 1900 <= entry["year"] <= 2099 and
             all(isinstance(entry[k], str) and entry[k].strip() for k in ("venue", "team")),
             f"{n} 论文年份、出处或研究团队异常")
    return origins


def sections(s, idpat, name):
    blocks = re.split(r'(?m)^<a id="(' + idpat + r')"></a>\n', s)[1:]
    result = {}
    for i, b in zip(blocks[::2], blocks[1::2]):
        fail(i not in result, name + " 重号 " + i)
        result[i] = b.strip()
    return result


def merge(name, ns, qs, ans, *, origin=None):
    n = name[:2]
    q = sections(qs, n + "-q[0-9]+", name)
    a = sections(ans, n + "-a[0-9]+", name)
    k = sections(ns, n + "-k[0-9]+", name)
    for text, letter, ids in ((ns, "k", k), (qs, "q", q), (ans, "a", a)):
        actual = re.findall(r'<a id="([^"]+)"></a>', text)
        fail(
            actual == list(ids)
            and all(re.fullmatch(n + "-" + letter + r"\d{2}", x) for x in ids),
            name + " 编号格式错误 " + str(actual),
        )
    fail(
        len(k) > 0 and ns.count("## 第一层") == ns.count("## 第二层") == 1,
        name + " 笔记层次或知识点缺失",
    )
    fail(5 <= len(q) <= 8, name + " 题量异常")
    missing = set(q) ^ {i.replace("-a", "-q") for i in a}
    fail(not missing, name + " 题目或解析缺失 " + str(missing))
    title, body = ns.split("\n", 1)
    body = body.split("<!-- navigation -->")[0].strip()
    story = ROOT / "guides" / "narratives" / f"{n}.md"
    fail(story.exists(), f"{name} 失效链接 {story.name}")
    # Exercise groups read the original notes before the review copy is assembled.
    raw = read(story).strip()
    check_headings(raw, story.name)
    titles = dict(re.findall(r"^#{2,3} (\d+-k\d+) (.+)$", raw, re.M))
    fail(set(titles) == set(k), name + " 讲稿与原理编号不一致")
    for key, label in titles.items():
        fail(re.fullmatch(r"### \d+\. " + re.escape(label), k[key].splitlines()[0]),
             key + " 原理笔记与讲稿标题不一致")
    primer, peer = supplement.markdown(name, k)
    # Old answer links must land on the visible lesson, not inside the archive fold.
    body = re.sub(r'<a id="\d+-k\d+"></a>\n\n', '', body)
    narrative = re.sub(r"^(#{2,3}) (\d+-k\d+) (.+)$",
                       r'<a id="\2"></a>\n\n#\1 \3', raw, flags=re.M)
    narrative = re.sub(r"^## ", "### ", narrative, flags=re.M)
    narrative = re.sub(r"^# .+? · ", "## ", narrative)
    if origin is None:
        origin = paper_origins()[n]
    heading, content = narrative.split("\n\n", 1)
    byline = f'**{origin["venue"]} {origin["year"]}** · {origin["team"]}'
    narrative = f"{heading}\n\n{byline}\n\n{content}"
    narrative = re.sub(r"^> (.+?) · 第 (\d+)(.*?) 页$",
                       rf"> [\1 · 第 \2\3 页](../markdown/{name}#p\2)", narrative, flags=re.M)
    out = [
        title,
        "<!-- 自动整合稿。修改 guides/narratives、notes、questions、answers、supplement 中的源文件。 -->",
        f"[全部资料](../README.md) · [英文阅读版](../markdown/{name}) · [入门与例题](#primer) · [跳到自测](#quiz) · [补充题](#peer) · [独立练习](../questions/{name})",
        narrative,
        "<details>\n<summary>原理笔记与补充例题</summary>",
        body,
        "</details>",
        primer,
        '<a id="quiz"></a>\n\n## 第三层　考点自测',
        "每题单选。先尝试解释另外三个选项，再展开解析。",
    ]
    for id, stem in q.items():
        aid = id.replace("-q", "-a")
        fail(f"../answers/{name}#{aid}" in stem, name + " 题号跳转错误 " + id)
        stem = stem.split("\n\n[核对")[0].rstrip()
        options = re.findall(r"^- ([A-D])\. (.+)$", stem, re.MULTILINE)
        fail(
            [x for x, y in options] == list("ABCD")
            and len({y for x, y in options}) == 4,
            name + " 选项异常 " + id,
        )
        answer = a[aid]
        fail(
            len(re.findall(r"\*\*答案[　 ]+[ABCD]\*\*", answer)) == 1
            and "第 " in answer
            and " 页" in answer,
            name + " 缺答案或页码 " + aid,
        )
        fail(
            f"### {id}　" in answer and f"../questions/{name}#{id}" in answer,
            name + " 题号跳转错误 " + id,
        )
        ref = re.search(r"\[原文第 (\d+).*?\]\(\.\./markdown/([^#]+)#p(\d+)\)", answer)
        fail(ref and ref[1] == ref[3] and ref[2] == name, name + " 原文定位错误 " + aid)
        fail(
            any(f"../notes/{name}#{kid})" in answer for kid in k),
            name + " 未关联本篇知识点 " + aid,
        )
        answer = answer.replace(f"../notes/{name}#", "#").replace(
            f"../questions/{name}#", "#"
        )
        out.append(
            f'<a id="{id}"></a>\n\n{stem}\n\n<details>\n<summary>查看答案与依据 · {id}</summary>\n\n{answer}\n\n</details>'
        )
    out.append(peer)
    out.append("[返回自测](#quiz) · [全部资料](../README.md)")
    return "\n\n".join(out) + "\n"


def links(documents):
    parser = MarkdownIt("commonmark", {"html": True}).enable("table")
    for path, s in documents.items():
        markup = parser.render(s)
        for url in re.findall(r'(?:href|src)="([^"]+)"', markup):
            t, _, a = unquote(html.unescape(url)).partition("#")
            if re.match(r"^\w+:", t):
                continue
            dest = (path.parent / t).resolve() if t else path
            fail(dest in documents or dest.exists(), f"{path.name} 失效链接 {url}")
            if a and dest.suffix == ".md":
                doc = documents[dest] if dest in documents else read(dest)
                fail(
                    doc.count(f'id="{a}"') == 1 or ("## " + a + "\n") in doc,
                    f"{path.name} 锚点异常 {url}",
                )


def build(names, check=False):
    review = {}
    docs = {}
    origins = paper_origins()
    for name in names:
        notes, q, a = sources(name)
        for d, s in zip(("notes", "questions", "answers"), (notes, q, a)):
            docs[ROOT / d / name] = s
        review[ROOT / "review" / name] = merge(name, notes, q, a, origin=origins[name[:2]])
    links({**review, **docs})
    if not check:
        Path("review").mkdir(exist_ok=True)
    for p, s in review.items():
        if check:
            fail(p.exists() and read(p) == s, "整合稿过期 " + p.name)
        elif not p.exists() or read(p) != s:
            tmp = p.with_suffix(".tmp")
            tmp.write_text(s, encoding="utf8", newline="\n")
            tmp.replace(p)
    print(
        "review:",
        len(review),
        "mock:",
        sum(x.count("<summary>查看答案") for x in review.values()),
        "peer:", sum(x.count("<summary>核对答案与原文") for x in review.values()),
    )


if __name__ == "__main__":
    args = [int(x) for x in sys.argv[1:] if x.isnumeric()]
    files = sorted(
        p.name
        for p in Path("notes").glob("[0-9][0-9]-*.md")
        if not args or int(p.name[:2]) in args
    )
    numbers = {int(name[:2]) for name in files}
    fail(
        len(numbers) == len(files) and numbers == set(args or range(1, 23)),
        "存在重号或缺少笔记",
    )
    for sub in ("answers", "questions"):
        actual = {
            p.name
            for p in Path(sub).glob("[0-9][0-9]-*.md")
            if not args or int(p.name[:2]) in args
        }
        fail(actual == set(files), sub + " 文件不匹配 " + str(actual ^ set(files)))
    build(files, "--check" in sys.argv)
