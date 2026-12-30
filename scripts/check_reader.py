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


def check_guide(c, blocks):
    name = c["id"]
    raw = read(ROOT / "guides" / (name + ".md"))
    keys = re.findall(r"^## (\d+-k\d+) ", raw, re.M)
    fail(keys == [t["id"] for t in c["topics"]] and sorted(keys) == sorted(blocks),
         name + " 知识点缺失、重号或讲解顺序不符")
    fail(c["caseTitle"] in raw and c["case"] in raw, name + " 缺案例")
    fail("<table>" in c["comparison"] and
         plain(c["comparison"]) == plain(md.render(raw.split("## 对照\n")[1].split("## 变式")[0])),
         name + " 缺对照表")
    fail(c["variation"].endswith("？") and c["solution"] and
         raw.strip().endswith(c["variation"] + "\n\n" + c["solution"]), name + " 变式不符")
    for i, t in enumerate(c["topics"], 1):
        key = t["id"]
        section = raw.split("## " + key + " ")[1].split("\n## ")[0].strip()
        title, text, route, point = section.split("\n\n")
        fail(t["step"] == f"{i:02}" and title == t["label"] and
             plain(md.render(text)) == plain(t["lesson"]) and "data-page" in t["lesson"] and
             route == "> " + " → ".join(t["nodes"]) and point == "- " + t["keypoint"],
             key + " 图文、出处或复述要点不符")


def check():
    page = read(ROOT / "index.html")
    fail(not re.search(r"软件安全|SoftwareSecurity|software-security|file:/|<script src=|[A-Z]:\\", page), "检查课程名和路径")
    data = json.loads(re.search(r'id="library">(.*?)</script>', page, re.S)[1])
    chapters = data["chapters"]
    papers = [c for c in chapters if c.get("file")]
    categories = json.loads(read(ROOT / "guides/paper_types.json"))
    origins = json.loads(read(ROOT / "guides/paper_origins.json"))
    assigned = [n for v in categories.values() for n in v["ids"]]
    fail(sorted(assigned) == sorted(c["id"] for c in papers), "每篇论文须有且仅有一个文献类型")
    for c in chapters:
        if not c.get("file"):
            fail("paperType" not in c and "origin" not in c, "课堂延伸不应带论文标签")
            continue
        origin = origins[c["id"]]
        byline = f'**{origin["venue"]} {origin["year"]}** · {origin["team"]}'
        fail(c["origin"] == origin and byline in read(ROOT / "review" / c["file"]),
             c["id"] + " 论文来源与整合稿不一致")
        tag = c["paperType"]
        entry = categories[tag["code"]]
        fail(c["id"] in entry["ids"] and all(tag[k] == entry[k] for k in ("label", "focus")),
             c["id"] + " 文献标签或阅读提示不一致")
    names = sorted(p.name for p in Path("notes").glob("[0-9][0-9]-*.md"))
    fail(len(names) == 22 and names == [c["file"] for c in papers], "论文目录不符")
    routes = re.findall(r"\]\(\./index.html#([^)]+)\)", read(ROOT / "README.md"))
    expected = {c["id"] for c in papers} | {f"group-{i}" for i in range(1, 7)}
    overview_ids = {"storage", "rpc-summary", "models", "chips", "cluster", "classroom"}
    fail({c["id"] for c in chapters if c.get("isOverview")} == overview_ids, "专题总述入口不全")
    expected.update(overview_ids)
    charts = data["visuals"]
    fail(all(any(k.startswith(c["id"] + "-") for k in charts) for c in papers), "缺少文内图表")
    interactive = {k for k, v in charts.items() if v["kind"] in {"replay", "csr"}}
    fail(interactive == {"03-k05", "04-k04", "06-k03", "09-k03", "18-k03"}, "交互图表与知识点不符")
    expected.update(interactive)
    tools = {"search", "practice", "mine", "notes", "exam", "mistakes", "rpc-k01"}
    fail(set(routes) == expected | tools | {"all", "mock", "class", "rpc", "extra", "favorites", "backup", "peer", "glossary", "basic", "applied"},
         "README 入口不全")
    navigation = page.split('<div class="paths"', 1)[1].split('</div>', 1)[0]
    fail(re.findall(r'<button id="(\w+)"', navigation) == ["learn", "overview", "mine"],
         "主导航与三项学习任务不符")
    fail('data-study="search"' in page and 'data-study="compare"' not in page, "工具入口异常")
    groups = json.loads(re.search(r'id="contrasts">(.*?)</script>', page, re.DOTALL)[1])
    fail(groups == json.loads(read(ROOT / "guides/contrasts.json")) and len(groups) == 12, "跨篇辨析数据不符")
    topics = {t["id"]: t for c in chapters for t in c["topics"]}
    used = set()
    for group in groups:
        ids = [row[0] for row in group["items"]]
        fail(len(ids) == len(set(ids)) and all(k in topics for k in ids), group["id"] + " 辨析关联异常")
        used.update(ids)
        fail(all(topics[k].get("lesson") or any(q.get("analysis") for q in topics[k]["questions"])
                 for k in ids), group["id"] + " 缺可回看的依据")
        fail(any(q.get("choices") for k in ids for q in topics[k]["questions"]), group["id"] + " 本组无练习")
    fail(all(any(t["id"] in used for t in c["topics"]) for c in papers), "有论文未参与跨篇辨析")
    fail(sum(len(c["topics"]) for c in papers) == 105, "知识点总数异常")
    glossary_source = read(ROOT / "notes/术语表.md")
    fail(len(data["glossary"]) == 175 and all(
        f"| {term} | {meaning} |" in glossary_source
        for term, meaning in data["glossary"].items()), "术语表不符")
    peer_ids = set()
    total = 0
    for c in papers:
        file = c["file"]
        raw = read(ROOT / "guides/narratives" / (c["id"] + ".md"))
        ordered = re.findall(r"^#{2,3} (\d+-k\d+) ", raw, re.M)
        fail(c["order"] == ordered and set(ordered) == {t["id"] for t in c["topics"]}, file + " 叙述顺序")
        fail(raw.splitlines()[0].endswith(c["headline"]), file + " 引言")
        fail(raw.split("\n\n")[1] == c["overview"], file + " 概览不符")
        for key in ordered + [None]:
            s = topics[key]["story"] if key else c["evidence"]
            pages = str(s["page"]) + ("–" + str(s["end"]) if s["page"] != s["end"] else "")
            prefix = "#" * s["level"] + " " + key + " " if key else "## "
            text = f"{prefix}{s['title']}\n\n> {s['section']} · 第 {pages} 页\n\n" + "\n\n".join(s["paragraphs"])
            fail(text in raw, (key or file) + " 讲稿或页码有差异")
        notes, qs, ans = sources(file)
        notes = notes.split("<!-- navigation -->")[0]
        blocks = sections(notes, r"\d+-k\d+", file)
        questions = sections(qs, r"\d+-q\d+", file)
        answers = sections(ans, r"\d+-a\d+", file)
        check_guide(c, blocks)
        source = json.loads(read(ROOT / "supplement" / (c["id"] + ".json")))
        peer = {q["id"]: q for q in source.pop("questions")}
        fail(c["primer"] == source, file + " 入门讲解不符")
        fail(plain(c["intro"]) == plain(md.render(notes.split("考前速记\n")[1].split("## 第二层")[0])), file)
        fail((ROOT / unquote(c["pdf"])).is_file(), file)
        count = 0
        for t in c["topics"]:
            key = t["id"]
            title, body = blocks[key].split("\n\n", 1)
            fail(title.endswith(t["name"]) and plain(md.render(body)) ==
                 plain(" ".join(b for _, b in t["blocks"])), "知识点内容差异 " + key)
            for q in t["questions"]:
                if q["source"] == "peer":
                    row = peer.pop(q["id"])
                    peer_ids.add(int(q["id"][-3:]))
                    fail(not {"加密和认证", "加密和重传", "权限位", "文件权限", "磁盘目录权限"}
                         .intersection(q["choices"].values()), q["id"] + " 请检查跨课程干扰项")
                    fail(row["topic"] == key and q["name"] == row["stem"]
                         and list(q["choices"].values()) == row["options"]
                         and q["correct"] == row["answer"]
                         and f'data-page="{row["page"]}"' in q["ref"]
                         and f'href="#{key}"' in q["ref"]
                         and q["analysis"] == row["why"]
                         and plain(q["evidence"]) == " ".join("".join(row["evidence"]).split()), q["id"] + " 补充题不符")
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
                     q["analysis"] == dict(re.findall(r"\*\*([A-D])\*\* (.+)", "\n".join(why))), qid + " 答案差异")
                label = footer.split("]")[0][1:]
                p = re.search(r"#p(\d+)\)", footer)[1]
                fail(f"#{key})" in footer and label in plain(q["ref"]) and
                     f'data-page="{p}"' in q["ref"], qid + " 关联差异")
        fail(count == len(questions), file + " 漏题")
        fail(not peer, file + " 漏补充题")
        total += count
        for p in re.findall(r'data-page="(\d+)"', json.dumps(c, ensure_ascii=False).replace('\\"', '"')):
            fail(1 <= int(p) <= c["pages"], file + " 页码越界")
    fail(len(peer_ids) == 88 and sum(k <= 300 for k in peer_ids) == 44
         and peer_ids <= set(range(1, 601)), "精选题编号或基础、应用题量异常")
    extra = {q["id"]: q for c in chapters for t in c["topics"] for q in t["questions"] if q["source"] not in ("mock", "peer")}
    task = read(ROOT / "任务文档.md")
    reasons = sections(read(ROOT / "answers/课堂示例.md"), r"class-q\d+", "课堂示例")
    for num, answer in [(1, "B"), (2, "B"), (14, "C"), (15, "B")]:
        q = extra[f"class-q{num:02}"]
        fail(q["analysis"] == dict(re.findall(r"\*\*([A-D])\*\* (.+)", reasons[q["id"]])), q["id"])
        raw = task.split(f"**{num}. ")[1].split("\n\n", 2)
        fail(raw[0] == q["name"] + "**" and q["correct"] == answer and
             raw[1].splitlines() == [f"- {k}. {v}" for k, v in q["choices"].items()], q["id"])
    rpc = extra["rpc-q01"]
    fail(rpc["name"] in task and plain(rpc["answer"]) ==
         plain(md.render(task.split("](./assets/RPC调用流程图.svg)")[1].split("<!--")[0])), "RPC 差异")
    rpc_guide = topics["rpc-k01"]["rpcGuide"]
    lesson = read(ROOT / "guides/RPC.md")
    fail(len(rpc_guide["rows"]) == 10 and
         all("| " + " | ".join(row) + " |" in lesson for row in rpc_guide["rows"]), "RPC 案例行异常")
    related = read(ROOT / "notes/关联知识.md")
    for i in (1, 2):
        q = extra[f"more-q{i:02}"]
        fail(q["name"] in related and plain(q["answer"]) in related, q["id"])
    print(f"{len(groups)} comparisons, {len(papers)} guides, {sum(len(c['topics']) for c in papers)} topics, "
          f"{total} mock questions, {len(peer_ids)} peer questions, {len(extra)} classroom and extension exercises matched.")


if __name__ == "__main__":
    check()
