// Search the current Hugo pages locally. Published pages also use Pagefind for ranking.
(() => {
  const dialog = document.getElementById('site-search');
  const input = dialog.querySelector('input');
  const list = dialog.querySelector('#search-results');
  const status = dialog.querySelector('[role="status"]');
  const more = dialog.querySelector('.search-more');
  const pageSize = Infinity;
  let loaded,
    opener,
    timer,
    generation = 0;

  const math =
    /\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\\begin\{(equation\*?|align\*?|alignat\*?|gather\*?|multline\*?)\}[\s\S]*?\\end\{\1\}|(?<!\\)\$[^$\n]+?(?<!\\)\$/g;
  const normalize = (text) => text.replace(/\s+/g, ' ').trim();

  async function readPage(url, rules) {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) return null;
    // Template contents stay inert while we extract text from local HTML.
    const template = document.createElement('template');
    template.innerHTML = await response.text();
    const root = template.content;
    const main = root.querySelector('[data-pagefind-body]');
    const title = root.querySelector('[data-pagefind-meta="title[content]"]')?.content;
    if (!main || !title) return null;

    const skip = [
      ...rules.skipTags,
      ...rules.skipClasses.map((name) => '.' + name),
      '[data-pagefind-ignore]',
      '[hidden]',
      '[aria-hidden="true"]',
      '.hidden:not(section)',
      'details:not([open])',
      'a.inline-flex.mb-6',
      '.explore-section-head > a',
      '.quote-attribution > a',
      '.photo-credit > a',
    ];
    main.querySelectorAll(skip.join(',')).forEach((node) => node.remove());

    // Preserve paragraph boundaries and the spaces around inline links.
    const blocks = new Set(rules.blocks);
    const parts = [];
    function visit(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        parts.push(node.data.replace(/\s+/g, ' '));
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        const boundary = blocks.has(node.localName);
        if (boundary) parts.push('\n');
        node.childNodes.forEach(visit);
        if (boundary) parts.push('\n');
      }
    }
    visit(main);
    let text = parts.join('');
    if (main.hasAttribute('data-search-math')) text = text.replace(math, '…');
    return { url, title, text };
  }

  async function load() {
    const response = await fetch(dialog.dataset.fallbackUrl, { cache: 'no-store' });
    if (!response.ok) throw new Error('Search index unavailable');
    const index = await response.json();
    const records = Array.isArray(index)
      ? index
      : await Promise.all(index.pages.map((url) => readPage(url, index).catch(() => null)));
    const pages = records.filter(Boolean);
    if (!pages.length) throw new Error('No search pages available');
    // A title already has its own result. Skip standalone links to it in other listings.
    const titles = new Set(pages.map((page) => page.title.toLowerCase()));
    for (const page of pages) {
      const lines = page.text.split('\n').map(normalize);
      page.lines = [...new Set(lines)].filter((line) => {
        if (!line || titles.has(line.toLowerCase()) || line === '…') return false;
        if (/^See also /i.test(line) && pages.some((p) => line.includes(p.title))) return false;
        return !/^(?:See Live Demo Repository|Workshop presentation ↗)$/.test(line);
      });
    }
    let engine;
    if (Array.isArray(index) && dialog.dataset.preferPagefind === 'true') {
      engine = await import(dialog.dataset.indexUrl).catch(() => null);
    }
    return { pages, engine };
  }

  function highlight(element, text, pattern) {
    let offset = 0;
    for (const match of text.matchAll(pattern)) {
      const mark = document.createElement('mark');
      mark.textContent = match[0];
      element.append(text.slice(offset, match.index), mark);
      offset = match.index + match[0].length;
    }
    element.append(text.slice(offset));
  }

  // Prefer a complete sentence containing the query over a section heading or an equation.
  function excerpt(lines, terms) {
    const phrase = terms.join(' ');
    let best = '',
      score = -1,
      hit = 0;
    for (const line of lines) {
      for (const sentence of line.split(/(?<=[\p{L}\p{N}]{2}[.!?])\s+(?=[A-Z“])/u)) {
        const lower = sentence.toLowerCase();
        const matches = terms.filter((term) => lower.includes(term));
        if (!matches.length && (score >= 0 || sentence.length < 65 || sentence.includes('…'))) continue;
        const weight =
          matches.length * 10 +
          (lower.includes(phrase) ? 3 : 0) +
          (sentence.length >= 48 ? 2 : 0) +
          (sentence.includes('…') ? 0 : 2);
        if (weight <= score) continue;
        score = weight;
        best = sentence;
        hit = matches.length ? lower.indexOf(matches[0]) : 0;
      }
    }
    if (best.length <= 185) return best;
    const start = Math.max(0, Math.min(hit - 65, best.length - 185));
    const left = start ? best.lastIndexOf(' ', start) + 1 : 0;
    const end = best.indexOf(' ', left + 185);
    return (left ? '…' : '') + (end < 0 ? best.slice(left) : best.slice(left, end) + '…');
  }

  async function search(query) {
    const { pages, engine } = await (loaded ??= load());
    const terms = [...new Set(query.toLowerCase().split(/\s+/))];
    const results = [];
    for (const page of pages) {
      const title = page.title.toLowerCase();
      const needed = terms.filter((term) => !title.includes(term));
      // Do not join unrelated mentions from different paragraphs into one result.
      const lines = page.lines.filter((line) => {
        const lower = line.toLowerCase();
        return needed.every((term) => lower.includes(term));
      });
      if (needed.length && !lines.length) continue;
      results.push({
        url: page.url,
        title: page.title,
        snippet: excerpt(lines, terms),
        mentions: needed.length ? Math.min(3, lines.length) : 0,
      });
    }
    // When an announcement simply quotes a work's full title, prefer the work itself.
    const key = (text) =>
      text
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();
    const titles = new Set(results.flatMap((item) => [key(item.title), key(item.snippet)]));
    const unique = results.filter((item) => {
      const quoted = item.snippet.match(/^[^:]+:\s*["“](.+)["”]\.?$/);
      return !quoted || !titles.has(key(quoted[1]));
    });
    // Pagefind ranks full words. Keep literal matches for acronyms, substrings and punctuation too.
    const ranks = new Map();
    if (engine && unique.length > 1) {
      try {
        const found = await engine.search(query);
        const items = await Promise.all(found.results.map((result) => result.data()));
        items.forEach(({ url }, i) => ranks.set(new URL(url, document.baseURI).pathname, i));
      } catch {
        // The local index remains usable when Pagefind cannot load.
      }
    }
    const score = (page) => {
      const title = page.title.toLowerCase();
      const hits = terms.filter((term) => title.includes(term)).length;
      return (
        (title === query.toLowerCase() ? 100 : 0) +
        hits * 10 +
        page.mentions +
        1 / ((ranks.get(page.url) ?? pages.length) + 1)
      );
    };
    unique.sort((a, b) => score(b) - score(a));
    return { results: unique, terms };
  }

  function show({ results, terms }) {
    const escaped = terms.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const phrase = new RegExp(escaped.join(' '), 'giu');
    const words = new RegExp(escaped.sort((a, b) => b.length - a.length).join('|'), 'giu');
    const patternFor = (text) => (text.toLowerCase().includes(terms.join(' ')) ? phrase : words);
    status.textContent = results.length
      ? `${results.length} matching page${results.length === 1 ? '' : 's'}`
      : 'No results found.';
    let shown = 0;
    function append() {
      const batch = results.slice(shown, shown + pageSize);
      for (const page of batch) {
        const link = document.createElement('a');
        link.href = page.url;
        const heading = document.createElement('strong');
        heading.className = 'pagefind-ui__result-title';
        highlight(heading, page.title, patternFor(page.title));
        link.append(heading);
        const snippet = page.snippet;
        if (snippet) {
          const p = document.createElement('p');
          highlight(p, snippet, patternFor(snippet));
          link.append(p);
        }
        list.append(link);
      }
      shown += batch.length;
      more.hidden = shown >= results.length;
    }
    more.onclick = () => {
      const next = shown;
      append();
      list.children[next]?.focus();
    };
    append();
  }

  function update() {
    const id = ++generation;
    clearTimeout(timer);
    const query = normalize(input.value);
    list.replaceChildren();
    more.hidden = true;
    status.textContent = '';
    if (!query) return;
    timer = setTimeout(async () => {
      status.textContent = 'Searching…';
      try {
        const data = await search(query);
        if (generation === id) show(data);
      } catch {
        if (generation === id) {
          loaded = null;
          status.textContent = 'Search is unavailable. Please try again.';
        }
      }
    }, 95);
  }

  function openSearch() {
    if (dialog.open) return;
    opener = document.activeElement;
    dialog.showModal();
    document.documentElement.classList.add('search-open');
    input.focus();
    update();
  }
  input.addEventListener('input', update);
  document
    .querySelectorAll('.site-search-trigger')
    .forEach((button) => button.addEventListener('click', openSearch));
  dialog.querySelector('[data-close-search]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      dialog.close();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dialog.close();
    }
  });
  dialog.addEventListener('close', () => {
    ++generation;
    clearTimeout(timer);
    document.documentElement.classList.remove('search-open');
    opener?.focus();
  });
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
    }
  });
})();
