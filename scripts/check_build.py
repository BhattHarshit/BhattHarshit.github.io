"""Check local links, page assets and the two search indexes after a production build."""

from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
import json
import re
import sys


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.urls = []
        self.title = None
        self.indexed = False
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "data-pagefind-body" in attrs:
            self.indexed = True
        if attrs.get("data-pagefind-meta") == "title[content]":
            self.title = attrs["content"]
        for attr in (
            "href",
            "src",
            "poster",
            "data-fallback-url",
            "data-index-url",
            "data-style-url",
        ):
            if attrs.get(attr):
                self.urls.append(attrs[attr])
        if "srcset" in attrs:
            self.urls.extend(
                item.strip().split()[0]
                for item in attrs["srcset"].split(",")
                if item.strip()
            )


def check(root):
    errors = set()
    pages = {}
    for file in root.rglob("index.html"):
        page = Page(file.read_text(encoding="utf-8"))
        url = "/" + file.relative_to(root).as_posix().removesuffix("index.html")
        if page.indexed:
            pages[url] = page.title
        for href in page.urls:
            dest = urlsplit(urljoin(url, href))
            if dest.netloc or dest.scheme:
                continue
            path = root / unquote(dest.path.lstrip("/"))
            if path.is_dir():
                path /= "index.html"
            if not path.is_file():
                errors.add(f"{url} links to missing {href}")

    records = json.loads((root / "index.json").read_text(encoding="utf-8"))
    if (
        not pages
        or len(records) != len(pages)
        or {row["url"]: row["title"] for row in records} != pages
    ):
        errors.add("Search entries differ from the published pages.")
    for row in records:
        if re.search(r"\\(?:frac|begin|mathbb|mathsf|sigma|sum)\b", row["text"]):
            errors.add(f"Unrendered formula in search results for {row['url']}")
    if not (root / "pagefind/pagefind-entry.json").is_file():
        errors.add("Pagefind index missing.")
    if errors:
        raise SystemExit("\n".join(sorted(errors)))
    print(f"Links and search checked for {len(pages)} indexed pages.")


if __name__ == "__main__":
    check(Path(sys.argv[1] if len(sys.argv) > 1 else "public"))
