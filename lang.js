(function (global) {
  'use strict';

  const KEY = 'lang';
  const doc = global.document;
  const originals = new WeakMap();
  const originalAria = new WeakMap();

  function get() {
    try {
      return global.localStorage.getItem(KEY) === 'pt' ? 'pt' : 'es';
    } catch (_) {
      return 'es';
    }
  }

  function t(es, pt) {
    return get() === 'pt' ? pt : es;
  }

  function apply(root = doc) {
    const pt = get() === 'pt';
    doc.documentElement.lang = pt ? 'pt' : 'es';
    root.querySelectorAll('[data-pt]').forEach((el) => {
      if (!originals.has(el)) originals.set(el, el.innerHTML);
      el.innerHTML = pt ? el.dataset.pt : originals.get(el);
    });
    root.querySelectorAll('[data-pt-aria]').forEach((el) => {
      if (!originalAria.has(el)) originalAria.set(el, el.getAttribute('aria-label'));
      el.setAttribute('aria-label', pt ? el.dataset.ptAria : originalAria.get(el));
    });
  }

  function toggle() {
    try {
      global.localStorage.setItem(KEY, get() === 'pt' ? 'es' : 'pt');
    } catch (_) {}
    apply();
  }

  global.I18N = { KEY, get, t, apply, toggle };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', () => apply());
  else apply();
})(window);
