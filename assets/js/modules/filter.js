export function initFilter() {
  const buttons = document.querySelectorAll('[data-tag-filter]');
  const items = document.querySelectorAll('[data-tags]');
  if (!buttons.length || !items.length) return;

  const apply = (tag) => {
    buttons.forEach((b) => {
      const active = b.dataset.tagFilter === tag;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    items.forEach((el) => {
      if (tag === 'all') {
        el.hidden = false;
        return;
      }
      const list = (el.dataset.tags || '').split('|').filter(Boolean);
      el.hidden = !list.includes(tag);
    });
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tag = btn.dataset.tagFilter;
      apply(tag);
      const url = new URL(window.location.href);
      if (tag === 'all') url.searchParams.delete('tag');
      else url.searchParams.set('tag', tag);
      window.history.replaceState({}, '', url);
    });
  });

  const initial = new URLSearchParams(window.location.search).get('tag')?.toLowerCase();
  if (initial && Array.from(buttons).some((b) => b.dataset.tagFilter === initial)) {
    apply(initial);
  }
}
