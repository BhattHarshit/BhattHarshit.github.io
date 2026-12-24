// Citation, abstract and clipboard controls.
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-publication-panel]');
  if (b) {
    const item = b.closest('li');
    const panel = item?.querySelector(`[data-panel="${b.dataset.publicationPanel}"]`);
    if (panel) {
      panel.hidden = !panel.hidden;
      b.setAttribute('aria-expanded', String(!panel.hidden));
    }
  }
  const copy = e.target.closest('.publication-copy');
  if (copy) {
    const panel = copy.closest('.publication-panel'),
      status = panel.querySelector('.copy-status');
    try {
      await navigator.clipboard.writeText(panel.querySelector('code').textContent);
      status.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(panel.querySelector('code'));
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      status.textContent = 'Selected — press Ctrl/Cmd+C';
    }
  }
});
