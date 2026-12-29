"""Negative tests use only temporary fixtures, never modify course sources."""

import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import study
import supplement
from check import page_body, split_pages
from study import links, merge, sources


class IntegrityTests(unittest.TestCase):
    def setUp(self):
        self.name = "10-PagedAttention.md"
        self.ns, self.q, self.a = sources(self.name)

    def test_repeatable(self):
        first = merge(self.name, self.ns, self.q, self.a)
        self.assertEqual(first, merge(self.name, self.ns, self.q, self.a))
        # IDs, not the file order of the answers, determine which answer is shown.
        a, last = self.a.split('<a id="10-a06">')
        header, other = a.split('<a id="10-a01">')
        reordered = header + '<a id="10-a06">' + last + '\n<a id="10-a01">' + other
        self.assertEqual(first, merge(self.name, self.ns, self.q, reordered))

    def test_visible_lesson_anchors(self):
        page = merge(self.name, self.ns, self.q, self.a)
        self.assertEqual(page.count('id="10-k02"'), 1)
        self.assertLess(page.index('id="10-k02"'), page.index('<details>'))

    def test_paper_origins(self):
        origins = study.paper_origins()
        self.assertEqual(origins["13"]["year"], 2020)
        self.assertIn("戴尔", origins["21"]["team"])
        origins["10"]["year"] = "未知"
        with patch("study.read", return_value=json.dumps(origins)):
            with self.assertRaisesRegex(ValueError, "10 论文年份"):
                study.paper_origins()
        del origins["10"]
        with patch("study.read", return_value=json.dumps(origins)):
            with self.assertRaisesRegex(ValueError, "篇目编号"):
                study.paper_origins()

    def test_lesson_headings(self):
        study.check_headings("## 02-k02 tablet 分片与定位\n\n首次请求发给谁？", "02")
        for heading in ("## 02-k02 tablet 是什么", "#### 首次请求发给谁", "# 02 地址缓存？"):
            with self.subTest(heading=heading), self.assertRaisesRegex(ValueError, "标题"):
                study.check_headings(heading, "02")
        with self.assertRaisesRegex(ValueError, "10-k01.*标题"):
            merge(self.name, self.ns.replace("### 1. ", "### 1. 旧标题", 1), self.q, self.a)

    def test_lessons(self):
        from build_html import narrative
        src = (study.ROOT / 'guides/narratives/01.md').read_text('utf8')
        ids = {f'01-k{i:02}': {} for i in range(1, 6)}
        meta = {'id': '01', 'pages': 13}
        parts = src.rsplit('\n## ', 1)
        with patch('build_html.read', return_value=parts[0]):
            with self.assertRaisesRegex(ValueError, '实验依据'):
                narrative(meta, ids)
        with patch('build_html.read', return_value=src.replace('第 8–10 页', '第 8–99 页')):
            with self.assertRaisesRegex(ValueError, '页码'):
                narrative(meta, ids)
        with patch('build_html.read', return_value=src.replace('## 01-k01', '### 01-k01')):
            with self.assertRaisesRegex(ValueError, '编号'):
                narrative(meta, ids)

    def test_rpc_direction(self):
        from build_html import rpc_guide
        raw = (study.ROOT / 'guides/RPC.md').read_text('utf8')
        answer = (study.ROOT / '任务文档.md').read_text('utf8').split('](./assets/RPC调用流程图.svg)')[1].split('<!--')[0]
        bad = raw.replace('| 8 | 服务器操作系统 | 客户端操作系统 |', '| 8 | 服务器操作系统 | 客户存根 |')
        with patch('build_html.read', return_value=bad):
            with self.assertRaisesRegex(ValueError, '第 3 步|第 8 步'):
                rpc_guide(answer)

    def test_course_boundary(self):
        name = "03-Spanner.md"
        raw = json.loads(study.read(study.ROOT / "supplement/03.json"))
        topics = study.sections(sources(name)[0], r"03-k\d+", name)
        # Spanner safe time is in scope. A second course block or a mislabeled
        # imported stem must fail before either output is written.
        self.assertTrue(supplement.load(name, topics))
        with patch.object(Path, "read_text", return_value=json.dumps({**raw, "qs": []})):
            with self.assertRaisesRegex(ValueError, "字段异常"):
                supplement.load(name, topics)
        raw["questions"][0]["stem"] = "什么是零日漏洞？"
        with patch.object(Path, "read_text", return_value=json.dumps(raw)):
            with self.assertRaisesRegex(ValueError, "其他课程题目"):
                supplement.load(name, topics)

    def test_duplicate(self):
        with self.assertRaisesRegex(ValueError, "重号"):
            merge(self.name, self.ns, self.q.replace("10-q02", "10-q01"), self.a)

    def test_option_reasons(self):
        from build_html import choice
        raw = "**1. 测试**\n\n- A. 甲\n- B. 乙\n- C. 丙"
        good = "**B** 依据\n- **A** 条件\n- **C** 反例"
        def build(why):
            return choice("class-q15", raw, "B", why, "class")
        self.assertEqual(build(good)["analysis"], {"A": "条件", "B": "依据", "C": "反例"})
        for bad in (good.split("\n- **C")[0], good.replace("**C**", "**A**"),
                    good.replace("**B**", "**C**"), good + "\n- **D** 多余"):
            with self.subTest(bad=bad), self.assertRaisesRegex(ValueError, "解析"):
                build(bad)

    def test_missing_answer(self):
        with self.assertRaisesRegex(ValueError, "10-q06"):
            merge(self.name, self.ns, self.q, self.a.split('<a id="10-a06">')[0])

    def test_orphan(self):
        with self.assertRaisesRegex(ValueError, "10-q07"):
            merge(self.name, self.ns, self.q, self.a + '\n<a id="10-a07"></a>\nextra')

    def test_swapped_answer(self):
        with self.assertRaisesRegex(ValueError, "10-q01"):
            merge(self.name, self.ns, self.q.replace("#10-a01", "#10-a02"), self.a)

    def test_bad_link_preserves_previous_copy(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            path = root / "review" / self.name
            path.parent.mkdir()
            path.write_bytes(b"last good review")
            story = Path("guides/narratives") / (self.name[:2] + ".md")
            (root / story).parent.mkdir(parents=True)
            (root / story).write_bytes((study.ROOT / story).read_bytes())
            with (
                patch.object(study, "paper_origins", return_value=study.paper_origins()),
                patch.object(study, "ROOT", root),
                patch.object(
                    study,
                    "sources",
                    return_value=("[bad](missing.md)\n" + self.ns, self.q, self.a),
                ),
                self.assertRaisesRegex(ValueError, "失效链接"),
            ):
                study.build([self.name])
            self.assertEqual(path.read_bytes(), b"last good review")

    def test_missing_anchor(self):
        with self.assertRaisesRegex(ValueError, "锚点异常"):
            links({Path("test.md").resolve(): "[test](#unknown)"})

    def test_missing_page(self):
        with self.assertRaisesRegex(ValueError, "页码"):
            split_pages('<a id="p1"></a>\ntext', 2, self.name)

    def test_missing_picture(self):
        with self.assertRaisesRegex(ValueError, "缺图"):
            page_body(
                "## Page 1\n[PDF](../paper.pdf#page=1)\nText",
                1,
                Path("paper.pdf"),
                Path("p01.webp"),
            )

    def test_broken_img_src(self):
        with self.assertRaisesRegex(ValueError, "失效链接"):
            links({Path("test.md").resolve(): "![missing](does-not-exist.png)"})


if __name__ == "__main__":
    unittest.main()
