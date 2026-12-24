"""Unit tests for generated-site search preparation (no Hugo dependency)."""

import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from build_search import AnnotateMath, Doc, build


class SearchPreparation(unittest.TestCase):
    def test_delimiters_and_entities(self):
        html = r"""<!doctype html><html><head><title>Wrong | Harshit Bhatt</title><meta data-pagefind-meta="title[content]" content="Low-Rank Matrix Approximation"></head><body><header><h1>Harshit Bhatt</h1></header><main data-pagefind-body data-search-math><p>Before $A\in\mathbb R^{m\times n}$ after \(B\), and &amp; then $$\sum_{j=k+1}^{r}\sigma_j^2$$.</p><p>\[x&lt;y\]</p><p>\begin{align}a&=b\label{eq:one}\end{align}</p><code>$literal$</code><script>const x='$not indexed$';</script><p>Text outside math.</p></main></body></html>"""
        annotated, n = AnnotateMath(html).result()
        self.assertEqual(n, 5)
        self.assertEqual(AnnotateMath(annotated).result(), (annotated, 0))
        self.assertIn(r"\begin{align}a&=b\label{eq:one}\end{align}", annotated)
        self.assertIn(r"\[x&lt;y\]", annotated)
        self.assertIn("<code>$literal$</code>", annotated)
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            (root / "index.json").write_text('["/"]')
            (root / "index.html").write_text(html)
            (root / "old").mkdir()
            (root / "old/index.html").write_text(
                "<main data-pagefind-body>Removed article</main>"
            )
            build(root)
            [record] = json.loads((root / "index.json").read_text())
            self.assertEqual(record["title"], "Low-Rank Matrix Approximation")
            self.assertIn("Before", record["text"])
            self.assertIn("Text outside math.", record["text"])
            self.assertNotIn("$", record["text"])
            self.assertNotIn("\\", record["text"])
            self.assertNotIn("Harshit Bhatt", record["text"])

    def test_nonmath_page_untouched(self):
        html = "<main data-pagefind-body><p>Price $4 and $5.</p></main>"
        self.assertEqual(AnnotateMath(html).result(), (html, 0))

    def test_minified_optional_endtags(self):
        html = r"<main data-pagefind-body data-search-math><p>First $x$<p>Second $$y$$<ul><li>Third \(z\)<li>Fourth</ul></main>"
        annotated, n = AnnotateMath(html).result()
        self.assertEqual(n, 3)
        d = Doc()
        d.feed(annotated)
        self.assertNotIn("$", " ".join(d.text))
        self.assertIn("Fourth", " ".join(d.text))


if __name__ == "__main__":
    unittest.main()
