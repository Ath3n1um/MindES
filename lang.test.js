const assert = require('node:assert/strict');

const textEl = { innerHTML: 'ES', dataset: { pt: 'PT', en: 'EN' } };
const ariaEl = {
  attrs: { 'aria-label': 'ES aria' },
  dataset: { ptAria: 'PT aria', enAria: 'EN aria' },
  getAttribute(k) { return this.attrs[k]; },
  setAttribute(k, v) { this.attrs[k] = v; },
};

global.window = global;
global.document = {
  readyState: 'complete',
  documentElement: { lang: 'es' },
  querySelectorAll(sel) {
    if (sel === '[data-pt]') return [textEl];
    if (sel === '[data-pt-aria]') return [ariaEl];
    return [];
  },
  addEventListener() {},
};

const store = {};
global.localStorage = {
  getItem(k) { return k in store ? store[k] : null; },
  setItem(k, v) { store[k] = v; },
};

require('./lang.js');
const I18N = global.I18N;
assert.deepEqual(Object.keys(I18N).sort(), ['KEY', 'apply', 'get', 't', 'toggle']);
assert.equal(I18N.KEY, 'lang');
assert.equal(I18N.get(), 'es');
assert.equal(document.documentElement.lang, 'es');

I18N.toggle();
assert.equal(I18N.get(), 'pt');
assert.equal(store.lang, 'pt');
assert.equal(document.documentElement.lang, 'pt');
assert.equal(textEl.innerHTML, 'PT');
assert.equal(ariaEl.getAttribute('aria-label'), 'PT aria');
assert.equal(I18N.t('hola', 'olá', 'hello'), 'olá');

I18N.toggle();
assert.equal(I18N.get(), 'en');
assert.equal(store.lang, 'en');
assert.equal(document.documentElement.lang, 'en');
assert.equal(textEl.innerHTML, 'EN');
assert.equal(ariaEl.getAttribute('aria-label'), 'EN aria');
assert.equal(I18N.t('hola', 'olá', 'hello'), 'hello');
assert.equal(I18N.t('hola', 'olá'), 'hola');

I18N.toggle();
assert.equal(I18N.get(), 'es');
assert.equal(store.lang, 'es');
assert.equal(document.documentElement.lang, 'es');
assert.equal(textEl.innerHTML, 'ES');
assert.equal(ariaEl.getAttribute('aria-label'), 'ES aria');
assert.equal(I18N.t('hola', 'olá', 'hello'), 'hola');

localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
I18N.toggle();
assert.equal(I18N.get(), 'pt');
assert.equal(document.documentElement.lang, 'pt');
assert.equal(textEl.innerHTML, 'PT');
I18N.toggle();
assert.equal(I18N.get(), 'en');
assert.equal(document.documentElement.lang, 'en');
assert.equal(textEl.innerHTML, 'EN');
I18N.toggle();
assert.equal(I18N.get(), 'es');
assert.equal(document.documentElement.lang, 'es');

console.log('ok');
