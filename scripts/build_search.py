"""Apply the search rules in layouts/index.json to Pagefind and the fallback index."""

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote
import json
import re
import sys

VOID = set(
    "area base br col embed hr img input link meta param source track wbr".split()
)
SKIP = {
    "script",
    "style",
    "noscript",
    "template",
    "pre",
    "code",
    "textarea",
    "svg",
    "math",
    "button",
    "select",
}
# Match display delimiters first; single-dollar matches stay on one line.
MATH = re.compile(
    r"(?P<display>(?<!\\)\$\$[\s\S]*?(?<!\\)\$\$|\\\[[\s\S]*?\\\]|\\begin\{(?P<env>equation\*?|align\*?|alignat\*?|gather\*?|multline\*?)\}[\s\S]*?\\end\{(?P=env)\})|(?P<inline>\\\([^\n]*?\\\)|(?<![\\$])\$(?!\$)[^\n$]+?(?<!\\)\$(?!\$))"
)


class AnnotateMath(HTMLParser):
    """Insert wrappers into original text-node ranges without reserializing HTML."""

    def __init__(self, source):
        super().__init__(convert_charrefs=False)
        self.source = source
        self.stack = []
        self.start = None
        self.edits = []
        self.offsets = [0] + [m.end() for m in re.finditer("\n", source)]

    def pos(self):
        line, col = self.getpos()
        return self.offsets[line - 1] + col

    def flush(self, end):
        if self.start is None:
            return
        raw = self.source[self.start : end]
        for m in MATH.finditer(raw):
            cls = "search-math-display" if m.group("display") else "search-math-inline"
            self.edits.append(
                (
                    self.start + m.start(),
                    self.start + m.end(),
                    f'<span class="{cls}" data-pagefind-ignore="all">{m.group()}</span>',
                )
            )
        self.start = None

    def handle_starttag(self, tag, attrs):
        self.flush(self.pos())
        a = dict(attrs)
        parent = self.stack[-1] if self.stack else ("", False, False)
        math = parent[1] or "data-search-math" in a
        ignore = parent[2] or "data-pagefind-ignore" in a or tag in SKIP
        if tag not in VOID:
            self.stack.append((tag, math, ignore))

    def handle_startendtag(self, tag, attrs):
        self.flush(self.pos())

    def handle_endtag(self, tag):
        self.flush(self.pos())
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

    def text(self):
        if (
            self.stack
            and self.stack[-1][1]
            and not self.stack[-1][2]
            and self.start is None
        ):
            self.start = self.pos()

    def handle_data(self, data):
        self.text()

    def handle_entityref(self, name):
        self.text()

    def handle_charref(self, name):
        self.text()

    def handle_comment(self, data):
        self.flush(self.pos())

    def handle_decl(self, data):
        self.flush(self.pos())

    def handle_pi(self, data):
        self.flush(self.pos())

    def result(self):
        self.feed(self.source)
        self.close()
        self.flush(len(self.source))
        source = self.source
        for a, b, value in reversed(self.edits):
            source = source[:a] + value + source[b:]
        return source, len(self.edits)


class Doc(HTMLParser):
    """Keep paragraph breaks for snippets and mark excluded elements for Pagefind."""

    def __init__(self, rules=None):
        super().__init__()
        rules = rules or {}
        self.skip_classes = set(rules.get("skipClasses", []))
        self.skip_tags = set(rules.get("skipTags", SKIP))
        self.blocks = set(rules.get("blocks", []))
        self.stack = []
        self.text = []
        self.page_title = None
        self.has_body = False
        self.exclusions = []

    def skip(self, tag, attrs):
        classes = set(attrs.get("class", "").split())
        if tag in self.skip_tags or classes & self.skip_classes:
            return True
        if "hidden" in attrs or attrs.get("aria-hidden") == "true":
            return True
        # Conference sections are revealed and populated by the date filter.
        if "hidden" in classes and tag != "section":
            return True
        if tag == "details" and "open" not in attrs:
            return True
        if tag == "a":
            if {"inline-flex", "mb-6"} <= classes:
                return True
            if {
                "explore-section-head",
                "quote-attribution",
                "photo-credit",
            }.intersection(self.stack[-1][3]):
                return True
        return False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        parent = self.stack[-1] if self.stack else ("", False, False, ())
        body = parent[1] or "data-pagefind-body" in a
        ignore = parent[2] or "data-pagefind-ignore" in a
        if "data-pagefind-body" in a:
            self.has_body = True
        if a.get("data-pagefind-meta") == "title[content]":
            self.page_title = a.get("content")
        if (
            body
            and not parent[2]
            and {"search-math-inline", "search-math-display"}.intersection(
                a.get("class", "").split()
            )
        ):
            self.text.append("…")
        if body and not ignore and self.skip(tag, a):
            line, col = self.getpos()
            self.exclusions.append((line, col + len(tag) + 1))
            ignore = True
        if body and not ignore and tag in self.blocks:
            self.text.append("\n")
        if tag not in VOID:
            self.stack.append((tag, body, ignore, a.get("class", "").split()))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                _, body, ignore, _ = self.stack[i]
                if body and not ignore and tag in self.blocks:
                    self.text.append("\n")
                del self.stack[i:]
                break

    def handle_data(self, data):
        if self.stack and self.stack[-1][1] and not self.stack[-1][2]:
            self.text.append(re.sub(r"\s+", " ", data))

    def paragraphs(self):
        lines = (" ".join(line.split()) for line in "".join(self.text).splitlines())
        return "\n".join(
            dict.fromkeys(line for line in lines if line and line != self.page_title)
        )

    def annotate(self, source):
        offsets = [0] + [m.end() for m in re.finditer("\n", source)]
        pieces = []
        start = 0
        for line, col in self.exclusions:
            end = offsets[line - 1] + col
            pieces.extend((source[start:end], ' data-pagefind-ignore="all"'))
            start = end
        pieces.append(source[start:])
        return "".join(pieces)


def build(root):
    manifest = root / "index.json"
    rules = json.loads(manifest.read_text(encoding="utf-8"))
    if isinstance(rules, list):
        rules = {"pages": rules}
    records = []
    for url in rules["pages"]:
        if not isinstance(url, str):
            raise ValueError("Run Hugo before preparing the search index.")
        file = root / unquote(url.strip("/")) / "index.html"
        source = file.read_text(encoding="utf-8")
        html = source
        if "data-search-math" in html:
            html, _ = AnnotateMath(html).result()
        doc = Doc(rules)
        doc.feed(html)
        doc.close()
        if not doc.has_body or not doc.page_title:
            raise ValueError(f"Missing search metadata in {url}")
        html = doc.annotate(html)
        if html != source:
            file.write_text(html, encoding="utf-8")
        records.append(dict(url=url, title=doc.page_title, text=doc.paragraphs()))

    manifest.write_text(
        json.dumps(records, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    print(f"Indexed {len(records)} pages.")


if __name__ == "__main__":
    build(Path(sys.argv[1] if len(sys.argv) > 1 else "public"))
