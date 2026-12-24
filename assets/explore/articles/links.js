// Article references open separately so readers keep their place.
// In-page anchors and non-web actions keep their normal behavior.
document.querySelectorAll('.math-article a[href]').forEach((link) => {
  const href = link.getAttribute('href').trim();
  if (!href || href.startsWith('#')) return;
  let url;
  try {
    url = new URL(href, document.baseURI);
  } catch (_) {
    return;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  const current = new URL(window.location.href);
  if (
    url.origin === current.origin &&
    url.pathname === current.pathname &&
    url.search === current.search &&
    url.hash
  )
    return;
  link.target = '_blank';
  link.relList.add('noopener', 'noreferrer');
});
