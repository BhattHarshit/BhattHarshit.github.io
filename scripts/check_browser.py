"""Run browser checks on the built site with Playwright and Chromium."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os
import re
import sys
import threading

from playwright.sync_api import expect, sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_articles(page, base, articles):
    for article in articles:
        page.goto(base + article["url"])
        if page.locator("[data-search-math]").count():
            page.evaluate("MathJax.startup.promise")
            assert not page.locator('[data-mml-node="merror"]').count(), article[
                "title"
            ]
        expect(page.locator("main h1").first).to_have_text(article["title"])
        expect(page.locator("main > section > a").first).to_have_attribute(
            "href", re.compile(r"/explore/(articles/|#articles)$")
        )


def check_search(page, base, article):
    for pagefind in (True, False):
        page.goto(base + "/")
        if not pagefind:
            page.locator("#site-search").evaluate(
                "el => el.dataset.preferPagefind = 'false'"
            )
        page.keyboard.press("Control+k")
        field = page.locator("#site-search-ui input").first
        query = max(re.findall(r"\w+", article["title"]), key=len)
        field.fill(query)
        selector = (
            ".pagefind-ui__result-title" if pagefind else ".local-search-results strong"
        )
        expect(
            page.locator(selector).filter(has_text=article["title"]).first
        ).to_be_visible(timeout=12000)
        expect(page.locator("#site-search-ui")).not_to_contain_text(
            re.compile(r"\\(mathbb|sum|frac|sigma)\b")
        )
        page.keyboard.press("Escape")
        expect(page.locator("#site-search")).to_be_hidden()


def check_explore(page, base):
    page.goto(base + "/explore/")
    for width in (390, 600, 768, 1024, 1440):
        page.set_viewport_size({"width": width, "height": 900})
        assert page.evaluate("""() => {
          const shelf = document.querySelector('.explore-book-shelf');
          const tools = [...document.querySelector('.my-tools-grid').children]
            .map(el=>el.getBoundingClientRect());
          const rect = shelf.getBoundingClientRect();
          const books = [...shelf.children].map(el=>el.getBoundingClientRect());
          const visible = books.filter(r=>r.left>=rect.left-2 && r.right<=rect.right+2);
          return tools.every((r,i)=> tools.slice(i+1).every(s=>r.right<=s.left+1 || r.bottom<=s.top+1))
            && visible.length === Math.min(3,books.length)
            && document.documentElement.scrollWidth <= innerWidth+2;
        }"""), f"Explore layout at {width}px"
    for name in ("shelf", "quote"):
        next_button = page.locator(f"[data-{name}-next]")
        if next_button.is_visible() and next_button.is_enabled():
            next_button.click()
            previous = page.locator(f"[data-{name}-prev]")
            expect(previous).to_be_enabled()
            previous.click()
            expect(previous).to_be_disabled()


def check_gallery(page, base):
    page.goto(base + "/explore/photography/")
    if not page.locator(".photo-card").count():
        return
    expect(page.locator("#photo-grid")).to_have_class(re.compile("is-masonry"))
    for width in (390, 768, 1024, 1440):
        page.set_viewport_size({"width": width, "height": 900})
        page.wait_for_timeout(300)
        assert page.evaluate("""() => {
            const cards = [...document.querySelectorAll('.photo-card')].map(x=>x.getBoundingClientRect());
            return !cards.some((r,i)=>cards.slice(i+1).some(s=>
              Math.min(r.right,s.right)-Math.max(r.left,s.left)>2 &&
              Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>2));
        }"""), f"Photo overlap at {width}px"


def check(root):
    records = json.loads((root / "index.json").read_text(encoding="utf-8"))
    articles = [
        r
        for r in records
        if r["url"].startswith("/explore/articles/")
        and r["url"] != "/explore/articles/"
    ]
    handler = partial(QuietHandler, directory=str(root))
    with (
        ThreadingHTTPServer(("127.0.0.1", 0), handler) as server,
        sync_playwright() as pw,
    ):
        threading.Thread(target=server.serve_forever, daemon=True).start()
        base = f"http://127.0.0.1:{server.server_port}"
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"))
        page = browser.new_page(
            viewport={"width": 1440, "height": 900}, reduced_motion="reduce"
        )
        page.route(
            "**/*",
            lambda route: (
                route.continue_()
                if route.request.url.startswith(base + "/")
                else route.abort()
            ),
        )
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        check_articles(page, base, articles)
        check_search(page, base, articles[0] if articles else records[1])
        check_explore(page, base)
        page.goto(base + "/conferences/")
        if page.locator("#organized-events:visible").count():
            expect(page.locator('#page-toc a[href="#organized-events"]')).to_have_count(
                1
            )
        page.goto(base + "/publications/")
        button = page.locator('[data-publication-panel="citation"]').first
        if button.count():
            button.click()
            expect(button).to_have_attribute("aria-expanded", "true")
        check_gallery(page, base)
        assert not errors, errors
        browser.close()
        server.shutdown()
    print("Browser checks passed.")


if __name__ == "__main__":
    check(Path(sys.argv[1] if len(sys.argv) > 1 else "public"))
