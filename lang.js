(function (global) {
  'use strict';

  const KEY = 'lang';
  const LANGS = ['es', 'pt', 'en'];
  const doc = global.document;
  const originals = new WeakMap();
  const originalAria = new WeakMap();

  let current;
  try {
    const saved = global.localStorage.getItem(KEY);
    current = LANGS.includes(saved) ? saved : 'es';
  } catch (_) {
    current = 'es';
  }

  function get() {
    return current;
  }

  function t(es, pt, en) {
    if (current === 'pt') return pt;
    if (current === 'en') return en != null ? en : es;
    return es;
  }

  function apply(root = doc) {
    doc.documentElement.lang = current;
    root.querySelectorAll('[data-pt]').forEach((el) => {
      if (!originals.has(el)) originals.set(el, el.innerHTML);
      const value = current === 'pt' ? el.dataset.pt : current === 'en' ? el.dataset.en : null;
      el.innerHTML = value != null ? value : originals.get(el);
    });
    root.querySelectorAll('[data-pt-aria]').forEach((el) => {
      if (!originalAria.has(el)) originalAria.set(el, el.getAttribute('aria-label'));
      const value = current === 'pt' ? el.dataset.ptAria : current === 'en' ? el.dataset.enAria : null;
      el.setAttribute('aria-label', value != null ? value : originalAria.get(el));
    });
  }

  function toggle() {
    current = LANGS[(LANGS.indexOf(current) + 1) % LANGS.length];
    try {
      global.localStorage.setItem(KEY, current);
    } catch (_) {}
    apply();
  }

  global.I18N = { KEY, get, t, apply, toggle };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', () => apply());
  else apply();
})(window);
