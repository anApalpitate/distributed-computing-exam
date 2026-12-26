"""Compare the packed reader to the Markdown originals, independently of the UI."""
import json
import re
from html import unescape
from pathlib import Path
from urllib.parse import unquote

from markdown_it import MarkdownIt

from study import ROOT, fail, read, sections, sources

md = MarkdownIt("commonmark").enable("table")


def plain(html):
    return " ".join(unescape(re.sub("<[^>]+>", "", html)).split())


def check():
    page = read(ROOT / "index.html")
    fail(not re.search(r"软件安全|SoftwareSecurity|software-security|file:/|<script src=|[A-Z]:\\", page), "检查课程名和路径")
    data = json.loads(re.search(r'id="library">(.*?)</script>', page, re.S)[1])
    chapters = data["chapters"]
    papers = [c for c in chapters if c.get("file")]
    names = sorted(p.name for p in Path("notes").glob("[0-9][0-9]-*.md"))
    fail(len(names) == 22 and names == [c["file"] for c in papers], "论文目录不符")
    routes = re.findall(r"\]\(\./index.html#([^)]+)\)", read(ROOT / "README.md"))
    expected = {c["id"] for c in papers} | {f"group-{i}" for i in range(1, 6)}
    fail(set(routes) == expected | {"all", "mock", "class", "rpc", "extra"}, "README 入口不全")
    total = 0
    for c in papers:
        file = c["file"]
        notes, qs, ans = sources(file)
        notes = notes.split("<!-- navigation -->")[0]
        blocks = sections(notes, r"\d+-k\d+", file)
        questions = sections(qs, r"\d+-q\d+", file)
        answers = sections(ans, r"\d+-a\d+", file)
        fail(list(blocks) == [t["id"] for t in c["topics"]], file)
        fail(plain(c["intro"]) == plain(md.render(notes.split("考前速记\n")[1].split("## 第二层")[0])), file)
        fail((ROOT / unquote(c["pdf"])).is_file(), file)
        count = 0
        for t in c["topics"]:
            key = t["id"]
            title, body = blocks[key].split("\n\n", 1)
            fail(title.endswith(t["name"]) and plain(md.render(body)) ==
                 plain(" ".join(b for _, b in t["blocks"])), "知识点内容差异 " + key)
            for q in t["questions"]:
                if q["source"] != "mock":
                    continue
                qid = q["id"]
                count += 1
                stem = questions[qid].split("\n\n[核对")[0]
                opts = "\n".join(f"- {k}. {v}" for k, v in q["choices"].items())
                fail(stem == f'**{q["num"].split("-")[1]}. {q["name"]}**\n\n{opts}', qid + " 题文差异")
                a = answers[qid.replace("-q", "-a")]
                head, *why, footer = a.split("\n\n")
                fail(head == f'### {qid}　**答案 {q["correct"]}**' and
                     plain(q["analysis"]) == plain(md.render("\n\n".join(why))), qid + " 答案差异")
                label = footer.split("]")[0][1:]
                p = re.search(r"#p(\d+)\)", footer)[1]
                fail(f"#{key})" in footer and label in plain(q["ref"]) and
                     f'data-page="{p}"' in q["ref"], qid + " 关联差异")
        fail(count == len(questions), file + " 漏题")
        total += count
        for p in re.findall(r'data-page="(\d+)"', json.dumps(c, ensure_ascii=False).replace('\\"', '"')):
            fail(1 <= int(p) <= c["pages"], file + " 页码越界")
    extra = {q["id"]: q for c in chapters for t in c["topics"] for q in t["questions"] if q["source"] != "mock"}
    task = read(ROOT / "任务文档.md")
    for num, answer in [(1, "B"), (2, "B"), (14, "C"), (15, "B")]:
        q = extra[f"class-q{num:02}"]
        raw = task.split(f"**{num}. ")[1].split("\n\n", 2)
        fail(raw[0] == q["name"] + "**" and q["correct"] == answer and
             raw[1].splitlines() == [f"- {k}. {v}" for k, v in q["choices"].items()], q["id"])
    rpc = extra["rpc-q01"]
    fail(rpc["name"] in task and plain(rpc["answer"]) ==
         plain(md.render(task.split("](./assets/RPC调用流程图.svg)")[1].split("<!--")[0])), "RPC 差异")
    related = read(ROOT / "notes/关联知识.md")
    for i in (1, 2):
        q = extra[f"more-q{i:02}"]
        fail(q["name"] in related and plain(q["answer"]) in related, q["id"])
    print(f"{len(papers)} papers, {sum(len(c['topics']) for c in papers)} topics, "
          f"{total} mock questions, {len(extra)} classroom and extension exercises matched.")


if __name__ == "__main__":
    check()
