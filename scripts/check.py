"""Validate the delivered repository without depending on the ignored layout cache."""

import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path
from urllib.parse import quote

from books import f, key, pdf, save
from study import build, fail, links, read, sections, sources
from verify_images import digest


def compare_original():
    for n in (2, 10, 16):
        name = key(n) + ".md"
        old = subprocess.check_output(
            ["git", "show", "a1682213c51ac8093044520d40d33b024bdf0621:notes/" + name]
        ).decode("utf8")
        original, quiz = old.split("## 第三层")
        ns, qs, ans = sources(name)
        baseline = re.sub(
            r'<a id="\d+-k\d+"></a>\n\n', "", ns.split("<!-- navigation -->")[0]
        )
        # Compare only the original layer, accounting for the separately attributed example.
        baseline, examples = re.subn(r"\n\n\*\*同学补充 · 例解\*\*　[^\n]+", "", baseline)
        fail(examples == 1, name + " 补充例解数量异常")
        fail(original.strip() == baseline.strip(), name + " 首轮知识点变化")
        stems = re.findall(r"(?ms)^\*\*\d+\. .*?^- D\. [^\n]+", quiz)
        answers = re.findall(
            r"(?m)^\| \d+ \| \*\*([ABCD])\*\* \| (.*?) \| (.*?) \|", quiz
        )
        fail(len(stems) == len(answers) == 6, name + " 历史题目数量错误")
        questions = sections(qs, name[:2] + "-q[0-9]+", name)
        explanations = sections(ans, name[:2] + "-a[0-9]+", name)
        for i, (stem, (letter, why, ref)) in enumerate(zip(stems, answers), 1):
            qid = f"{n:02}-q{i:02}"
            a = explanations[qid.replace("-q", "-a")]
            fail(
                questions[qid].split("\n\n[核对")[0] == stem
                and f"**答案 {letter}**\n\n{why}\n\n[原文{ref}]" in a,
                qid + " 迁移差异",
            )
    print("18 legacy questions, options, answers, explanations and references matched.")


def check_evidence(n, doc):
    """Recover the words in a PDF text layer, ignoring layout and punctuation."""
    def normalize(text):
        return re.sub("[^a-z0-9]", "", unicodedata.normalize("NFKD", text).lower())

    rows = json.loads(read(Path(f"supplement/{n:02}.json")))["questions"]
    pages = {}
    for q in rows:
        page = q["page"]
        fail(1 <= page <= len(doc), q["id"] + " 原文页码越界")
        if page not in pages:
            pages[page] = normalize(doc[page - 1].get_text())
        excerpt = normalize("".join(q["evidence"]))
        fail(excerpt and excerpt in pages[page], q["id"] + " 请重新核对英文摘录与页码")


def split_pages(text, total, name):
    matches = re.split(r'(?m)^<a id="p(\d+)"></a>\n', text)[1:]
    fail(
        matches[::2] == [str(i + 1) for i in range(total)], name + " 页码不全或顺序错误"
    )
    return matches[1::2]


def page_body(section, k, src, fp):
    fail(
        f"## Page {k}\n" in section
        and f"../{quote(src.as_posix())}#page={k})" in section
        and f"![Page {k}](../{fp.as_posix()})" in section,
        f"{src} 第 {k} 页缺图或定位错误",
    )
    body = section.split("[回到页码](#top)")[-1].split("<details>")[0].strip()
    fail(
        body and "�" not in body and "![](box" not in body,
        f"{src} 第 {k} 页空白或有异常字符",
    )
    return body


def normal(text):
    return re.sub(
        "[^a-z0-9]",
        "",
        unicodedata.normalize("NFKD", re.sub(r"<[^<> ]{1,10}>", "", text)).lower(),
    )


def inspect(pg, body):
    # Long-text blocks with low word coverage need a second look. Count
    # graphical labels too so text inside a detected image cannot vanish silently.
    actual = normal(body)
    flags = []
    for b in pg.get_text("blocks"):
        if b[1] < 70 or b[1] > pg.rect.height - 60 or len(b[4]) < 65:
            continue
        words = [normal(w) for w in re.findall(r"[^\W\d_]{4,}", b[4])]
        lost = [w for w in words if w and w not in actual]
        if len(lost) >= 5 and len(lost) > len(words) * 0.24:
            flags.append(" ".join(b[4].split())[:52])
    return flags


def report(images):
    out = [
        "# 英文阅读版逐页核对记录",
        "[复习目录](../README.md) · [原文目录](../essays/文献索引.md) · [复核方法与限制](./README.md)",
        "每行对应一张 PDF 物理页。页号打开英文正文，原版打开整页图。图块包括公式和表格的对照图。文字差异按段筛查，图内标注、代码和复杂表格也会触发提示。各列的含义和复查结论见复核方法。",
        " · ".join(f"[{i:02}](#paper{i:02})" for i in range(1, 23)),
    ]
    total = crops = tables = equations = 0
    flagged = {}
    for n in range(1, 23):
        src = pdf(n)
        name = key(n)
        book = Path("markdown") / (name + ".md")
        item = images[name]
        fail(digest(src) == item["pdf"], name + " 原文已变动")
        with f.open(src) as doc:
            check_evidence(n, doc)
            parts = split_pages(read(book), len(doc), name)
            fail(len(item["pages"]) == len(doc), name + " 图像记录数量错误")
            for d in ("notes", "answers"):
                for span in re.findall(
                    r"(?<!期刊)第 ([0-9、，,–—\- ]+) 页", read(Path(d) / book.name)
                ):
                    fail(
                        all(0 < int(x) <= len(doc) for x in re.findall(r"\d+", span)),
                        name + " 引用页码越界 " + span,
                    )
            out.extend(
                [
                    f'<a id="paper{n:02}"></a>\n\n## {name} · {len(doc)} 页',
                    "| 页号 | PDF 对照 | 图块 | 表格 | 公式 | 文字差异提示（段） | 页面核对 |\n| ---: | --- | ---: | ---: | ---: | ---: | --- |",
                ]
            )
            for pg, part, row in zip(doc, parts, item["pages"]):
                k = pg.number + 1
                fp = Path(f"assets/papers/{n:02}/p{k:02}.webp")
                tag = f"{n}.{k}"
                fail(
                    row["page"] == k
                    and fp.exists()
                    and digest(fp) == row["webp"]
                    and row["mae"] <= 2,
                    tag + " 整页图缺失或变动",
                )
                body = page_body(part, k, src, fp)
                for fn, h in row["crops"].items():
                    cp = fp.with_name(fn)
                    fail(
                        cp.exists()
                        and digest(cp) == h
                        and "../" + cp.as_posix() + ")" in body,
                        tag + " 原图有变动或漏引 " + fn,
                    )
                flags = inspect(pg, body)
                if flags:
                    flagged[tag] = flags
                eq = body.count("$$") // 2
                tb = len(re.findall(r"(?m)^\|[-: |]+\|$", body))
                fail(body.count("$$") == 2 * eq, tag + " 公式不完整")
                for block in body.split("\n\n"):
                    if block.startswith("|") and "\n|---" in block:
                        widths = {
                            len(re.findall(r"(?<!\\)\|", line))
                            for line in block.splitlines()
                        }
                        fail(len(widths) == 1, tag + " 表格列数不一致")
                count = len(row["crops"])
                desc = NOTES.get(tag, "图文对照" if count else "正文对照")
                if flags:
                    if tag in {"2.11", "13.7", "14.29", "15.10", "15.11", "21.3"}:
                        desc = "复杂表格或图文示例，见原图"
                    elif tag in {"9.5", "21.25", "21.27"}:
                        desc = "代码清单，见原图"
                    else:
                        desc = "图内文字，见原图"
                if n == 14 and k >= 35:
                    desc = "按 PDF 文本重排附录示例"
                if n == 22 and k in (57, 58):
                    desc = "参考文献"
                if n == 18 and k in (10, 11, 12):
                    desc = "代码保留原版"
                out[-1] += (
                    f"\n| [{k}](../{book.as_posix()}#p{k}) | [原版](../{fp.as_posix()}) | {count} | {tb} | {eq} | {len(flags)} | {desc} |"
                )
                total += 1
                crops += count
                equations += eq
                tables += tb
    fail(total == 413, "总页数异常")
    if "--report" in sys.argv:
        Path("tmp").mkdir(exist_ok=True)
        save(Path("tmp/flags.json"), json.dumps(flagged, ensure_ascii=False, indent=2))
    print(
        total,
        "pages,",
        crops,
        "crops,",
        tables,
        "tables,",
        equations,
        "formulas,",
        len(flagged),
        "flagged pages",
    )
    return "\n\n".join(out) + "\n"


NOTES = {
    "4.12": "拆开客户端与主节点的合并单元格",
    "6.13": "补齐图 8 图注",
    "8.7": "分离图 4 至图 7 的并排图注",
    "9.12": "分离图 6 与图 7 的图注",
    "10.10": "补录图 12 图注",
    "11.11": "拆分并排表 1 和表 2",
    "13.8": "拆分表 4 和表 5",
    "15.3": "补录图 3 图注",
    "17.9": "函数误差表与脚注",
    "19.4": "M40 与 P100 规格表",
    "22.36": "展开加载与切换的合并行标题",
    "1.10": "作业统计表重排",
    "2.9": "吞吐表重排",
    "2.10": "集群表重排",
    "3.5": "TrueTime 接口表",
    "3.7": "提交等待推导",
    "3.12": "延迟表拆分表头",
    "5.19": "原页仅页脚",
    "9.13": "复制策略表重排",
    "10.5": "式 (4) 按原版保留粗体 1 的位置",
    "12.4": "补齐求和上下标",
    "12.5": "投影矩阵维度",
    "13.4": "边际概率与解码公式",
    "17.1": "分离作者栏与两栏正文",
    "17.17": "恢复分栏",
    "19.1": "拆分两栏",
    "19.5": "修复段落顺序",
    "20.3": "补录表 1",
    "20.7": "拆分三栏",
    "20.9": "拆分三栏",
    "21.5": "分离表 2、正文和图 3",
    "22.2": "还原可跳转目录",
    "22.3": "还原可跳转目录",
    "22.40": "重排两张吞吐量表",
}


def main():
    if "--legacy" in sys.argv:
        compare_original()
    names = [key(n) + ".md" for n in range(1, 23)]
    for d in ("markdown", "notes", "questions", "answers", "review"):
        fail(
            {p.name for p in Path(d).glob("[0-9][0-9]-*.md")} == set(names),
            d + " 文件编号异常",
        )
    build(names, True)
    target = Path("audit/pages.md")
    result = report(json.loads(read(Path("audit/images.json"))))
    if "--report" in sys.argv:
        save(target, result)
    fail(read(target) == result, "记录需要复查或更新")
    docs = {
        p.resolve(): read(p)
        for d in (
            ".",
            "essays",
            "audit",
            "scripts",
            "markdown",
            "notes",
            "questions",
            "answers",
            "guides",
            "guides/narratives",
            "review",
        )
        for p in Path(d).glob("*.md")
    }
    links(docs)
    print(len(docs), "documents, local links OK")


if __name__ == "__main__":
    main()
