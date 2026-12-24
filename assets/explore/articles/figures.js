// HODLR depth and low-rank approximation controls.

for (const figure of document.querySelectorAll('.hodlr-partition')) {
  const select = figure.querySelector('select');
  const group = figure.querySelector('[data-blocks]');
  const legend = figure.querySelector('.hodlr-key');
  const caption = figure.querySelector('figcaption');
  const colors = ['#e5e7eb', '#bacde9', '#92acd6', '#647eb4', '#435789'];

  function render() {
    const depth = Number(select.value);
    const leaves = 2 ** depth;
    const size = 16 / leaves;
    const blocks = [];

    function block(x, y, width, level) {
      blocks.push(`<rect x="${x}" y="${y}" width="${width}" height="${width}" fill="${colors[level]}"/>`);
    }

    function split(start, width, level) {
      if (level === depth || width === 1) return block(start, start, width, 0);
      const half = width / 2;
      const mid = start + half;
      block(start, mid, half, level + 1);
      block(mid, start, half, level + 1);
      split(start, half, level + 1);
      split(mid, half, level + 1);
    }

    split(0, 16, 0);
    group.innerHTML = blocks.join('');
    legend.innerHTML = colors
      .slice(0, depth + 1)
      .map((color, level) => {
        const label = level ? `Level ${level}` : depth ? 'Dense leaves' : 'Dense leaf';
        return `<span><i style="background:${color}"></i>${label}</span>`;
      })
      .join('');
    caption.textContent = `${leaves} dense diagonal block${depth ? 's' : ''} of size ${size} × ${size}, and ${2 * (leaves - 1)} off-diagonal blocks`;
  }

  select.addEventListener('change', render);
  render();
}

(() => {
  'use strict';
  const ns = 'http://www.w3.org/2000/svg';
  const node = (tag, attrs, txt) => {
    const e = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    if (txt !== undefined) e.textContent = txt;
    return e;
  };
  for (const lab of document.querySelectorAll('[data-rank-demo]')) {
    const input = lab.querySelector('input'),
      g = lab.querySelector('[data-bars]'),
      s = Array.from({ length: 32 }, (_, i) => Math.exp(-0.19 * i)),
      total = s.reduce((a, x) => a + x * x, 0);
    const render = () => {
      const k = +input.value;
      lab.querySelector('output').value = k;
      g.replaceChildren();
      for (const y of [15, 40, 65, 90, 115])
        g.append(node('line', { x1: 28, x2: 330, y1: y, y2: y, stroke: '#e5e7eb' }));
      s.forEach((v, i) =>
        g.append(
          node('rect', {
            x: 30 + i * 9.3,
            y: 115 - 100 * v,
            width: 7.5,
            height: 100 * v,
            fill: i < k ? '#536da6' : '#d0d5de',
          }),
        ),
      );
      g.append(
        node(
          'text',
          { x: 180, y: 139, 'font-size': 10, 'text-anchor': 'middle', fill: '#6b7280' },
          'Singular value index',
        ),
      );
      lab.querySelector('[data-error]').textContent = Math.sqrt(
        s.slice(k).reduce((a, x) => a + x * x, 0) / total,
      ).toExponential(2);
      lab.querySelector('[data-storage]').textContent = `${64 * k} / 1024`;
    };
    input.addEventListener('input', render);
    render();
  }
})();
