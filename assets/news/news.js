// Open a news story by slug and animate visible entries.
document.querySelectorAll('[data-internal-back]').forEach((link) => {
  try {
    const ref = new URL(document.referrer);
    if (ref.origin === location.origin && ref.pathname !== location.pathname) {
      link.href = ref.href;
      const label = link.querySelector('span');
      if (label) {
        label.textContent =
          ref.pathname === '/'
            ? 'Back to Home'
            : ref.pathname.startsWith('/explore/')
              ? 'Back to Explore'
              : 'Back';
      }
    }
  } catch {}
});

document.addEventListener('DOMContentLoaded', function () {
  const listView = document.getElementById('hb-news-list-view');
  const detailPanels = Array.from(document.querySelectorAll('[data-news-detail-panel]'));
  const detailLinks = Array.from(document.querySelectorAll('[data-news-detail-link]'));
  const backLinks = Array.from(document.querySelectorAll('[data-news-back]'));
  const entries = document.querySelectorAll('.hb-news-reveal');

  function showList(pushUrl, scroll = true) {
    detailPanels.forEach(function (panel) {
      panel.classList.remove('is-active');
    });

    if (listView) {
      listView.style.display = '';
    }

    if (pushUrl) {
      history.pushState(null, '', '/news/');
    }

    if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showDetail(slug, pushUrl) {
    const activePanel = detailPanels.find(function (panel) {
      return panel.getAttribute('data-news-detail-panel') === slug;
    });

    if (!activePanel) {
      showList(false);
      return;
    }

    if (listView) {
      listView.style.display = 'none';
    }

    detailPanels.forEach(function (panel) {
      panel.classList.remove('is-active');
    });

    activePanel.classList.add('is-active');

    if (pushUrl) {
      history.pushState(null, '', '/news/#' + slug);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function syncFromHash() {
    const slug = window.location.hash.replace('#', '');
    if (slug.startsWith('news-')) {
      showList(false, false);
      requestAnimationFrame(() => document.getElementById(slug)?.scrollIntoView({ block: 'start' }));
    } else if (slug) {
      showDetail(slug, false);
    } else {
      showList(false);
    }
  }

  detailLinks.forEach(function (link) {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      showDetail(link.getAttribute('data-news-detail-link'), true);
    });
  });

  backLinks.forEach(function (link) {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      showList(true);
    });
  });

  window.addEventListener('popstate', syncFromHash);
  syncFromHash();

  const observer = new IntersectionObserver(
    function (items) {
      items.forEach(function (item) {
        item.target.classList.toggle('is-visible', item.isIntersecting);
      });
    },
    {
      threshold: 0.16,
      rootMargin: '0px 0px -8% 0px',
    },
  );

  entries.forEach(function (entry) {
    observer.observe(entry);
  });
});
