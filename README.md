# Harshit Bhatt

Run `hugo server` from this folder for local editing. The deployment uses Hugo Extended 0.145.0, Node.js 22 and Python 3.

## Editing

Each section has an `_index.md` for its introduction and settings. Entries use Markdown or YAML in the same directory. Set `toc: true` for an outline, `math: true` for MathJax or `search: false` to omit a page from search.

| Within `content/` | Edit |
| --- | --- |
| `_index.md` | Profile, biography and recent news count |
| `research/` | Overview, figures and contribution summaries keyed by publication ID |
| `publications/` | Papers, reports, software and citation details in `records.yaml` |
| `conferences/` | Participation and organized events in `events.yaml` |
| `teaching/` | One folder per course offering, with start and end dates |
| `news/` | Stories in `_index.md` and photographs in `images/` |
| `explore/tools/` | One folder per tool. The `url` field controls its public address |
| `explore/articles/` | Articles and `preview_limit`. Link to a title with `{{< article "folder-name" >}}` |
| `explore/books/` | Books, essays, quotes, reflections and local covers |
| `explore/photography/` | Public entries in `gallery.yaml`, personal entries in `personal.yaml`, quiz and hover steps in `entrance.yaml` |

Put public originals in `content/explore/photography/images/`, personal originals in `personal/` and smaller copies in `previews/` alongside them. Filenames are case-sensitive. The quiz is a visual feature. Files in a public repository are accessible by URL.

Page templates live in `layouts/<section>/`. Reusable components live in `layouts/partials/`. Edit styles and scripts in `assets/<section>/` or shared navigation, outlines and search in `assets/site/`. Hugo maps section media to their public URLs in `hugo.toml`.

## Build and search

Run `npm ci` once, then `npm run build` for a clean publication build. Use `npm run serve` to inspect it. GitHub Pages runs this build on pushes to `hugo-source`.

Hugo lists searchable pages in `index.json`. Local search reads those pages directly. The publication build extracts their text, excludes formulas and builds Pagefind. The generated `public/` directory is disposable.

Run `npm run check` after building. For browser tests, install Playwright with `python3 -m pip install playwright` and `python3 -m playwright install chromium`, then run `npm run check:browser`.

## Dependencies

MathJax and Font Awesome Free SVG licenses are in `static/vendor/`. The base stylesheet includes Tailwind CSS 2.2.19 and modern-normalize 1.1.0 under the MIT license. Remote book covers fall back to local illustrations.
