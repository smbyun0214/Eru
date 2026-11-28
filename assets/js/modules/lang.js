const cache = new Map();
const MAX_CACHE = 20;

async function fetchDoc(url) {
  if (cache.has(url)) return cache.get(url);
  const res = await fetch(url, { credentials: 'same-origin' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
  if (cache.size >= MAX_CACHE) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }
  cache.set(url, doc);
  return doc;
}

export async function swapLanguage(url, onAfterSwap, pushHistory = true) {
  const main = document.querySelector('main.site-main');
  if (!main) {
    window.location.href = url;
    return;
  }
  try {
    const doc = await fetchDoc(url);
    const nextMain = doc.querySelector('main.site-main');
    if (!nextMain) {
      window.location.href = url;
      return;
    }
    const header = document.querySelector('header.site-header');
    const nextHeader = doc.querySelector('header.site-header');
    if (header && nextHeader) header.innerHTML = nextHeader.innerHTML;

    main.innerHTML = nextMain.innerHTML;

    const footer = document.querySelector('footer.site-footer');
    const nextFooter = doc.querySelector('footer.site-footer');
    if (footer && nextFooter) footer.innerHTML = nextFooter.innerHTML;

    document.title = doc.title;
    if (doc.documentElement.lang) document.documentElement.lang = doc.documentElement.lang;
    document.body.style.overflow = '';
    if (pushHistory) window.history.pushState({ langUrl: url }, '', url);
    onAfterSwap?.();
  } catch {
    window.location.href = url;
  }
}

export function initLangSwitch(onAfterSwap) {
  document.querySelectorAll('[data-lang-switch]').forEach((btn) => {
    const url = btn.dataset.langSwitch;
    if (!url) return;
    const prefetch = () => {
      if (!cache.has(url)) fetchDoc(url).catch(() => {});
    };
    btn.addEventListener('mouseenter', prefetch, { once: true });
    btn.addEventListener('focus', prefetch, { once: true });
    btn.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      swapLanguage(url, onAfterSwap, true);
    });
  });
}
