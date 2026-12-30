"""Build the self-contained reader from the checked Markdown sources."""
import argparse
import json
import re
from base64 import b64encode
from html import escape
from pathlib import Path
from urllib.parse import unquote
from xml.etree import ElementTree

from markdown_it import MarkdownIt

import supplement
import visuals
from diagrams import diagrams
from study import ROOT, build, check_headings, fail, paper_origins, read, sections, sources

READER = ROOT / "scripts/reader"
OUT = ROOT / "index.html"
MD = MarkdownIt("commonmark", {"html": False}).enable("table")
# Only selected crops referenced in the English reading copies, never whole pages.
FIGURES = {
    "01-k02": ("p03-00.png", "第 3 页 · 图 1　MapReduce 执行流程"),
    "10-k02": ("p06-00.png", "第 6 页 · 图 6　vLLM 块表映射"),
    "12-k02": ("p04-09.png", "第 4 页 · 式 (1)　缩放点积注意力"),
}


def render(source):
    html = MD.render(source).strip()
    html = re.sub(r"〔第 (\d+)[^〕]*页[^〕]*〕",
                  lambda m: f'<span data-page="{m[1]}">{m[0]}</span>', html)
    html = re.sub(r'href="\.\./review/[^"#]+#', 'href="#', html)
    html = html.replace('<a href="https:', '<a target="_blank" rel="noopener noreferrer" href="https:')
    return html.replace("<table>", '<div class="tableScroll" tabindex="0"><table>').replace(
        "</table>", "</table></div>"
    )


def image(path):
    kind = {".svg": "svg+xml", ".png": "png"}[path.suffix]
    return f"data:image/{kind};base64," + b64encode(path.read_bytes()).decode("ascii")


def catalog():
    papers = {}
    origins = paper_origins()
    for group in re.split(r"(?m)^## ", read(ROOT / "README.md")):
        for match in re.finditer(
            r"\| \[(\d\d) (.+?)\]\(\./review/(.+?\.md)\) \| (.*?) \| \[(\d+) 题\].*?\[(\d+) 页\]",
            group, re.M,
        ):
            n, name, file, recall, count, pages = match.groups()
            fail(n not in papers and file.startswith(n + "-"), file)
            papers[n] = dict(id=n, name=name, group=group.splitlines()[0],
                             file=file, recall=recall, count=int(count), pages=int(pages),
                             origin=origins[n])
    fail(list(papers) == [f"{i:02}" for i in range(1, 23)], "README 篇目编号异常")
    fail(sum(p["pages"] for p in papers.values()) == 413, "页数异常")
    categories = json.loads(read(ROOT / "guides/paper_types.json"))
    for code, category in categories.items():
        fail(re.fullmatch(r"[a-z-]+", code) and category["label"].strip()
             and category["focus"].strip() and category["ids"], f"文献类别异常 {code}")
        for n in category["ids"]:
            fail(n in papers and "paperType" not in papers[n], f"文献类别编号无效或重复 {n}")
            papers[n]["paperType"] = dict(code=code, label=category["label"], focus=category["focus"])
    missing = [n for n in papers if "paperType" not in papers[n]]
    fail(not missing, f"缺少文献类别 {missing}")
    levels = json.loads(read(ROOT / "guides/paper_difficulty.json"))
    fail(set(levels) == {"易", "中", "难"} and
         sorted(n for ids in levels.values() for n in ids) == sorted(papers),
         "每篇论文须有且仅有一个阅读难度")
    for level, ids in levels.items():
        for n in ids:
            papers[n]["difficulty"] = level
    return papers


def choice(key, raw, correct, analysis, source, ref=""):
    head, options = raw.strip().split("\n\n", 1)
    number, name = re.fullmatch(r"\*\*(\d+)\. (.+)\*\*", head).groups()
    opts = dict(re.findall(r"^- ([A-D])\. (.+)$", options, re.M))
    letters = "ABC" if key == "class-q15" else "ABCD"
    fail("".join(opts) == letters and correct in opts and
         len(options.splitlines()) == len(opts), key + " 选项或答案异常")
    num = key[:2] + "-" + number if source == "mock" else "第 " + number + " 题"
    # The first line explains the key. The list must cover every remaining option once.
    order = correct + letters.replace(correct, "")
    reasons = {}
    lines = analysis.splitlines()
    fail(len(lines) == len(order), key + " 解析条数与选项不符")
    for i, (letter, line) in enumerate(zip(order, lines)):
        prefix = ("" if i == 0 else "- ") + f"**{letter}** "
        fail(line.startswith(prefix), f"{key} 解析应先解释正确项，再依次解释错项，缺 {letter}")
        reasons[letter] = line[len(prefix):].strip()
    return dict(id=key, name=name, num=num, choices=opts, correct=correct,
                source=source, analysis=reasons, ref=ref)


def topic(key, name, text=""):
    # Keep the original paragraph order, including tables between examples.
    blocks = []
    for paragraph in text.split("\n\n") if text else []:
        kind = "map" if paragraph.startswith("|") else "explain"
        if blocks and blocks[-1][0] == kind:
            blocks[-1][1] += "\n\n" + paragraph
        else:
            blocks.append([kind, paragraph])
    return dict(id=key, num=key[-2:], name=name, questions=[],
                blocks=[[kind, render(s)] for kind, s in blocks])


def guide(data, topics):
    """Bind a worked example, figure and self-check to each stable note ID."""
    n = data["id"]
    raw = read(ROOT / "guides" / f"{n}.md").strip()
    main, variation = raw.split("\n\n## 变式\n\n")
    check_headings(main, n)
    main, table = main.split("\n\n## 对照\n\n")
    header, *steps = main.split("\n\n## ")
    name, case = header.split("\n\n")
    fail(name.startswith("# " + n + " ") and table.startswith("|"), n + " 案例格式异常")
    ordered = []
    for index, step in enumerate(steps, 1):
        title, body, diagram, keypoint = step.split("\n\n")
        key, label = title.split(" ", 1)
        fail(key in topics and "step" not in topics[key], key + " 步骤编号异常")
        nodes = diagram.removeprefix("> ").split(" → ")
        fail(diagram.startswith("> ") and len(nodes) == 3 and all(nodes), key + " 图解异常")
        fail(keypoint.startswith("- ") and len(keypoint) > 8, key + " 缺复述要点")
        ref = re.search(r"〔第 ([\d、–]+) 页[^〕]*〕$", body)
        fail(ref and all(1 <= int(p) <= data["pages"] for p in re.findall(r"\d+", ref[1])),
             key + " 讲解页码异常")
        t = topics[key]
        t.update(step=f"{index:02}", label=label, nodes=nodes, lesson=render(body),
                 keypoint=keypoint[2:])
        ordered.append(t)
    fail(len(ordered) == len(topics), n + " 漏知识点")
    prompt, solution = variation.split("\n\n")
    return dict(caseTitle=name[5:], case=case, comparison=render(table),
                variation=prompt, solution=solution, topics=ordered)


def narrative(data, topics):
    """Keep the author's sequence separate from the demonstration's execution order."""
    n = data["id"]
    path = ROOT / "guides" / "narratives" / f"{n}.md"
    opening, *blocks = re.split(r"\n\n(?=#{2,3} )", read(path).strip())
    heading, summary = opening.split("\n\n", 1)
    fail(heading.startswith(f"# {n} ") and " · " in heading and summary.strip(), n + " 缺导语")
    order, previous = [], 0
    evidence = None
    for block in blocks:
        line, citation, *body = block.split("\n\n")
        ref = re.fullmatch(r"> (.+) · 第 (\d+)(?:–(\d+))? 页", citation)
        fail(ref and body and all(p.strip() for p in body), line + " 缺出处或正文")
        start, end = int(ref[2]), int(ref[3] or ref[2])
        fail(1 <= start <= end <= data["pages"] and evidence is None, line + " 页码或顺序异常")
        unit = dict(section=ref[1], page=start, end=end, paragraphs=body)
        match = re.fullmatch(r"(#{2,3}) (\d+-k\d+) (.+)", line)
        if not match:
            fail(line.startswith("## ") and not re.search(r"-k\d+", line), line + " 总结格式异常")
            evidence = dict(title=line[3:], **unit)
            continue
        level, key, title = match.groups()
        fail(key in topics and key not in order and (order or level == "##"), key + " 讲稿编号异常")
        fail(previous <= start, key + " 章节页序异常")
        previous = start
        order.append(key)
        tables = {}
        for i, paragraph in enumerate(body):
            if paragraph.startswith("|"):
                tables[i] = render(paragraph)
                fail("<table>" in tables[i], key + " 表格格式异常")
        topics[key]["story"] = dict(title=title, level=len(level), tables=tables, **unit)
    fail(set(order) == set(topics) and evidence, n + " 缺知识点或实验依据")
    return dict(headline=heading.split(" · ", 1)[1], overview=summary, order=order, evidence=evidence)


# Each overview precedes its group's first entry, outside the continuous reading range.
OVERVIEWS = {
    "01": ("storage", "Storage.md"),
    "04": ("rpc-summary", None),
    "10": ("models", "Models.md"),
    "15": ("chips", "Chips.md"),
    "22": ("cluster", "Cluster.md"),
    "more": ("classroom", "Classroom.md"),
}


def group_overview(group, members):
    slug, file = OVERVIEWS[members[0]["id"]]
    if slug == "rpc-summary":
        # Keep the original interactive lesson and its two public section anchors.
        return dict(id=slug, name="通信路径与六篇论文对照", group=group, isOverview=True,
                    topics=[topic("rpc-terms", "高频术语"), topic("rpc-papers", "六篇论文的关注点")])
    raw = read(ROOT / "guides" / file).strip()
    check_headings(raw, group)
    opening, *sections = raw.split("\n\n## ")
    title, summary = opening.split("\n\n")
    fail(title.startswith("# ") and summary.strip(), file + " 缺少总述标题或导语")
    targets = {t["id"]: (c, t) for c in members for t in c["topics"]}
    items, covered = [], set()
    for section in sections:
        heading, links, *body, prompt, answer = section.split("\n\n")
        key, name = heading.split(" ", 1)
        fail(re.fullmatch(slug.split("-")[0] + r"-[a-z]+", key) and body and prompt.startswith("自测 · ")
             and answer.strip() and links.startswith("> ") and links[2:].split(), heading + " 总述格式异常")
        refs = []
        for target in links[2:].split():
            fail(target in targets, heading + " 总述链接异常 " + target)
            chapter, entry = targets[target]
            covered.add(chapter["id"])
            label = chapter["id"] + " " + chapter["name"] if chapter.get("file") else entry["name"]
            if chapter.get("file") and sum(k.startswith(chapter["id"] + "-") for k in links.split()) > 1:
                label += " · " + entry["story"]["title"]
            refs.append([target, label])
        item = topic(key, name)
        item["story"] = dict(title=name, paragraphs=body, refs=refs, check=[prompt, answer])
        items.append(item)
    fail(covered == {c["id"] for c in members}, group + " 总述未覆盖全部篇目")
    return dict(id=slug, name=title[2:], group=group, isOverview=True, overview=summary, topics=items)


def add_overviews(chapters):
    groups = {}
    for c in chapters:
        groups.setdefault(c["group"], []).append(c)
    fail({rows[0]["id"] for rows in groups.values()} == OVERVIEWS.keys(), "请核对专题总述与各组首篇")
    panels = json.loads(read(ROOT / "guides/overview_panels.json"))
    result = []
    for group, members in groups.items():
        overview = group_overview(group, members)
        if len(members) >= 3 and overview["id"] != "rpc-summary":
            panel = panels.pop(overview["id"])
            owners = {t["id"]: c["id"] for c in members for t in c["topics"]}
            rows = panel["rows"]
            fail(len(panel["modes"]) == len(panel["columns"]) == 3 and panel["terms"]
                 and all(len(row) == 2 and all(row) for row in panel["terms"] + panel["modes"])
                 and all(len(row) == 3 and all(row) for row in rows)
                 and sorted(owners.get(row[0], "") for row in rows) == sorted(c["id"] for c in members),
                 group + " 总述图表缺项或对照链接异常")
            overview["panel"] = panel
        result.extend([overview, *members])
    fail(not panels, "未使用的总述图表 " + str(list(panels)))
    return result


def rpc_guide(answer):
    raw = read(ROOT / "guides/RPC.md").strip()
    check_headings(raw, "RPC")
    intro, local, stubs, trace, practice = raw.split("\n\n## ")
    rows = [[s.strip() for s in line.strip("|").split("|")] for line in trace.splitlines()[4:]]
    steps = re.findall(r"^\| (\d+) \| (.+?) \| (.+?) \|$", answer, re.M)
    fail(len(steps) == len(rows) == 10, "RPC 步数异常")
    for i, (row, (number, who, _)) in enumerate(zip(rows, steps)):
        fail(len(row) == 4 and row[0] == number and row[3] and
             row[1] == ("服务过程" if who == "服务器" else who) and
             row[2] == rows[(i + 1) % 10][1] and row[1:3] == rows[9-i][2:0:-1],
             f"RPC 第 {number} 步方向或角色有误")
    return dict(summary=intro.split("\n\n", 1)[1], rows=rows,
                sections=[s.split("\n\n") for s in (local, stubs, practice.rsplit("\n\n", 1)[0])])


def paper(data, images):
    file, n = data["file"], data["id"]
    notes, qs, ans = sources(file)
    header, body = notes.split("## 第一层　考前速记\n", 1)
    intro, body = body.split("## 第二层　原理讲解\n", 1)
    title, citation = header.strip().split("\n\n")
    pdf = re.search(r'href="\.\./(essays/[^"]+)"', render(citation))[1]
    fail((ROOT / unquote(pdf)).is_file(), pdf)
    topics = {}
    for key, raw in sections(body.split("<!-- navigation -->")[0], n + r"-k\d+", file).items():
        heading, text = raw.split("\n\n", 1)
        name = re.fullmatch(r"### \d+\. (.+)", heading)[1]
        t = topics[key] = topic(key, name, text)
        illustration = ROOT / "guides" / f"{key}.svg"
        if illustration.exists():
            caption = ElementTree.parse(illustration).findtext("{http://www.w3.org/2000/svg}title")
            fail(caption and key not in FIGURES, key + " 图示标题缺失或重复")
            images[key] = image(illustration)
            t["figure"] = caption
        if key in FIGURES:
            crop, caption = FIGURES[key]
            path = Path("assets/papers") / n / crop
            english = read(ROOT / "markdown" / file)
            fail("../" + path.as_posix() in english, str(path))
            images[key] = image(path)
            t["figure"] = caption
            if key == "12-k02":
                t["formula"] = english.split("[对照原图](../" + path.as_posix() + ")")[0].split("$$")[-2].strip()
                fail("softmax" in t["formula"], key)
    answers = sections(ans, n + r"-a\d+", file)
    questions = sections(qs, n + r"-q\d+", file)
    fail(len(questions) == data["count"], file + " 与目录题量不符")
    for key, raw in questions.items():
        answer = answers[key.replace("-q", "-a")]
        head, analysis = answer.split("\n\n", 1)
        analysis, links = analysis.rsplit("\n\n", 1)
        correct = re.search(r"答案\s+([A-D])", head)[1]
        label, page, target = re.match(
            r"\[(原文第 .+?)\]\(.+?#p(\d+)\) · \[回看原理\]\(.+?#([^)]+)\)", links
        ).groups()
        fail(1 <= int(page) <= data["pages"], key + " 页码异常")
        ref = (f'<span data-page="{page}">{escape(label)}</span> · '
               f'<a href="#{target}">回看原理</a>')
        topics[target]["questions"].append(
            choice(key, raw.split("\n\n[核对")[0], correct, analysis, "mock", ref)
        )
    return dict(**data, diagrams=diagrams(n, topics, data["pages"]), title=title[5:], pdf=pdf, intro=render(intro),
                citation=render(citation).replace('href="../', 'href="'),
                **guide(data, topics), **narrative(data, topics))


def extras(chapters, images):
    task = read(ROOT / "任务文档.md")
    review = read(ROOT / "notes/试处理复核记录.md")
    related = read(ROOT / "notes/关联知识.md")
    extension, practice = related.split("## 换一种问法再试")
    prompts, solutions = practice.split("<details>")
    topics = {t["id"]: t for c in chapters for t in c["topics"]}
    more = []
    for idx, name in enumerate(["Spark RDD", "Dynamo"], 1):
        key = f"more-k{idx:02}"
        item = topics[key] = topic(key, name)
        more.append(item)
        prompt, solution = [re.search(rf"^{idx}\. (.*)$", s, re.M)[1] for s in (prompts, solutions)]
        item["questions"].append(dict(id=f"more-q{idx:02}", num=f"辨析 {idx}",
                                      name=prompt, source="extra", answer=render(solution)))
    chapters.append(dict(id="more", name="RDD 与 Dynamo", group="课堂延伸", topics=more))
    class_raw = re.findall(r"^\*\*\d+\. .+?\*\*\n\n(?:- [A-D]\. .+\n)+", task.split('<a id="rpc">')[0], re.M)
    mapping = {1: "10-k02", 2: "more-k01", 14: "more-k02", 15: "02-k01"}
    reasons = sections(read(ROOT / "answers/课堂示例.md"), r"class-q\d+", "课堂示例")
    for raw in class_raw:
        number = int(re.match(r"\*\*(\d+)", raw)[1])
        target = mapping[number]
        if number in (1, 15):
            line = re.search(rf"^\| 第 {number} 题，.*$", review, re.M)[0].split("|")
            analysis = line[3].strip()
            correct = re.search(r"\*\*(?:可见选项中 )?([A-D])", analysis)[1]
            ref = render(line[2].strip().replace(".md)", f".md#{target})"))
        else:
            slug = "rdd" if number == 2 else "dynamo"
            section = sections(extension, "rdd|dynamo", "关联知识")[slug]
            analysis = section.split("\n\n", 1)[1]
            correct = re.match(r"\*\*选 ([A-D])", analysis)[1]
            ref = ""
            topics[target]["classLesson"] = render(analysis)
        key = f"class-q{number:02}"
        title, why = reasons.pop(key).split("\n\n", 1)
        q = choice(key, raw, correct, why, "class", ref)
        fail(title == f'### {q["num"]}　{q["name"]}', key + " 课堂解析与题干不符")
        if number == 15:
            q["hint"] = re.search(r"^> (第 15 题.*)$", task, re.M)[1]
        topics[target]["questions"].insert(0, q)
    fail(not reasons, "多余的课堂解析")
    rpc = task.split("**练习题（根据课堂要求整理）**")[1].split("<!--")[0].strip()
    prompt, graphic, answer = rpc.split("\n\n", 2)
    caption, path = re.fullmatch(r"!\[(.+?)\]\(\./(.+?)\)", graphic).groups()
    fail(re.findall(r"^\| (\d+) \|", answer, re.M) == list(map(str, range(1, 11))), "RPC 步骤缺失")
    images["rpc"] = image(ROOT / path)
    item = topic("rpc-k01", "本地调用与远程调用")
    item["rpcGuide"] = rpc_guide(answer)
    item["questions"].append(dict(id="rpc-q01", num="简答", source="rpc",
                                  name=prompt, answer=render(answer), figure=caption))
    chapters.append(dict(id="rpc", name="RPC 调用基础", group="课堂延伸", topics=[item]))


def assign_exam_groups(questions, partial=False):
    """Keep stable IDs and grading, but sample equivalent variants at most once."""
    groups = json.loads(read(ROOT / "guides/exam_equivalents.json"))
    choices = {q["id"]: q for q in questions if q.get("choices")}
    used = set()
    for label, ids in groups.items():
        fail(len(ids) >= 2 and len(ids) == len(set(ids)) and not used.intersection(ids),
             label + " 去重分组重复或不完整")
        used.update(ids)
        for key in ids:
            if partial and key not in choices:
                continue
            fail(key in choices, f"{label} 无效单选题号 {key}")
            choices[key]["examGroup"] = ids[0]
    # Catch new identical stems even if option order or punctuation changes.
    stems = {}
    for key, q in choices.items():
        stem = re.sub(r"[\W_]+", "", q["name"].casefold())
        group = q.get("examGroup", key)
        fail(stems.setdefault(stem, group) == group, key + " 同题干需归入同一去重组")


def library(only=None):
    papers = catalog()
    selected = [papers[n] for n in (only or papers)]
    build([p["file"] for p in selected], True)
    images = {}
    chapters = [paper(p, images) for p in selected]
    if not only:
        extras(chapters, images)
        chapters = add_overviews(chapters)
    for chapter in chapters:
        if chapter.get("file"):
            supplement.attach(chapter)
    topics = [t for c in chapters for t in c["topics"]]
    questions = [q for t in topics for q in t["questions"]]
    for q in questions:
        if q.get("choices"):
            why = q["analysis"]
            fail(why.keys() == q["choices"].keys() and all(s.strip() for s in why.values())
                 and len(set(why.values())) == len(why), q["id"] + " 逐项解析缺失或重复")
    assign_exam_groups(questions, partial=bool(only))
    ids = [item["id"] for item in chapters + topics + questions]
    fail(len(set(ids)) == len(ids), "阅读器编号重复")
    if not only:
        counts = {s: sum(q["source"] == s for q in questions) for s in ("mock", "class", "extra", "rpc", "peer")}
        fail(counts == {"mock": 113, "class": 4, "extra": 2, "rpc": 1, "peer": 88}, str(counts))
    previous = json.loads(read(ROOT / "guides/previous_questions.json"))
    prior_v2 = json.loads(read(ROOT / "guides/previous_questions_v2.json"))
    prior_v3 = json.loads(read(ROOT / "guides/previous_questions_v3.json"))
    current = {q["id"]: q for q in questions}
    if only:
        prior_v3 = {k: v for k, v in prior_v3.items() if k in current}
        prior_v2 = {k: v for k, v in prior_v2.items() if k in current}
        previous = {k: v for k, v in previous.items() if k in current}
    fail(prior_v2.keys() <= previous.keys(), "第二版存档缺少第一版对应题")
    fail(prior_v3.keys() <= prior_v2.keys(), "第三版存档缺少第二版对应题")
    for key, old in [*previous.items(), *prior_v2.items(), *prior_v3.items()]:
        fail(key in current and current[key]["source"] in ("mock", "peer")
             and old["correct"] == current[key]["correct"] and list(old["choices"]) == list("ABCD")
             and old["name"] and old["explanation"], key + " 旧版题目或计分规则异常")
    return dict(chapters=chapters, images=images, previous=previous, priorV2=prior_v2, priorV3=prior_v3,
                glossary=supplement.glossary(),
                visuals=visuals.collect(chapters, partial=bool(only)))


def contrasts(data, partial=False):
    """Validate the new comparisons against the actual, stable knowledge point IDs."""
    groups = json.loads(read(ROOT / "guides/contrasts.json"))
    topics = {t["id"]: c["id"] for c in data["chapters"] for t in c["topics"]}
    result, ids, covered = [], set(), set()
    for group in groups:
        key = group["id"]
        fail(re.fullmatch("[a-z-]+", key) and key not in ids, f"辨析编号 {key} 异常")
        ids.add(key)
        fail(all(group[k].strip() for k in ("title", "ask", "answer")), f"辨析 {key} 缺题设或讲解")
        rows = group["items"]
        fail(len(rows) >= 2 and all(len(r) == 4 and all(v.strip() for v in r) for r in rows),
             f"辨析 {key} 条目异常")
        if partial and any(r[0] not in topics for r in rows):
            continue
        for tid, *_ in rows:
            fail(tid in topics, f"辨析 {key} 引用了不存在的知识点 {tid}")
            covered.add(topics[tid])
        result.append(group)
    if not partial:
        missing = {c["id"] for c in data["chapters"] if c.get("file")} - covered
        fail(not missing, f"辨析未覆盖 {sorted(missing)}")
    return result


def encode_data(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")


def build_html(only=None):
    parts = {k: read(READER / name) for k, name in
             [("STYLE", "style.css"), ("SCRIPT", "reader.js"), ("ART", "chapter.svg")]}
    for name in ("diagrams", "study", "exam", "mobile", "paths", "reading", "visuals", "rpc_network", "overviews"):
        parts["STYLE"] += "\n" + read(READER / f"{name}.css")
    for name in ("diagrams", "study", "exam", "records", "mobile", "visuals", "rpc_network", "overviews", "paths"):
        marker = "// INSERT " + name.upper()
        fail(parts["SCRIPT"].count(marker) == 1, f"缺少 {name} 脚本入口")
        parts["SCRIPT"] = parts["SCRIPT"].replace(marker, read(READER / f"{name}.js"))
    data = library(only)
    parts["DATA"] = encode_data(data)
    parts["CONTRASTS"] = encode_data(contrasts(data, partial=bool(only)))
    return re.sub(r"{{(\w+)}}", lambda m: parts[m[1]], read(READER / "template.html"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="只读检查生成结果")
    args = parser.parse_args()
    html = build_html()
    if args.check:
        fail(OUT.exists() and read(OUT) == html, "请更新 index.html")
    elif not OUT.exists() or read(OUT) != html:
        temp = OUT.with_suffix(".html.tmp")
        temp.write_text(html, encoding="utf8", newline="\n")
        temp.replace(OUT)
    print(f"{OUT.name} · {len(html.encode('utf8')) // 1024} KiB")
