"""Negative tests use only temporary fixtures, never modify course sources."""

import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import study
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

    def test_duplicate(self):
        with self.assertRaisesRegex(ValueError, "重号"):
            merge(self.name, self.ns, self.q.replace("10-q02", "10-q01"), self.a)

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
            with (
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
