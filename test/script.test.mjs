// Page scripts (block.js) run against a tiny fake page, so they can be tested without a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// Just enough DOM for the slideshow script.
class El {
  constructor(tag, cls = '') {
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.attrs = new Map();
    this.dataset = {};
    this.listeners = {};
    this.classes = new Set();
    this.className = cls;
    this.classList = { add: (c) => this.classes.add(c), remove: (c) => this.classes.delete(c), contains: (c) => this.classes.has(c) };
  }
  set className(v) { this.classes = new Set(String(v).split(' ').filter(Boolean)); }
  get className() { return [...this.classes].join(' '); }
  append(...kids) { this.children.push(...kids); }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  fire(type, e = {}) { for (const fn of this.listeners[type] ?? []) fn({ target: this, preventDefault() {}, ...e }); }
  setAttribute(n, v) { this.attrs.set(n, String(v)); }
  getAttribute(n) { return this.attrs.get(n) ?? null; }
  hasAttribute(n) { return this.attrs.has(n); }
  removeAttribute(n) { this.attrs.delete(n); }
  set src(v) { this.setAttribute('src', v); }
  set srcset(v) { this.setAttribute('srcset', v); }
  get all() { return this.children.flatMap((c) => [c, ...c.all]); }
  querySelector(sel) {
    return this.all.find((e) => (sel.startsWith('.') ? e.classList.contains(sel.slice(1)) : e.tagName === sel.toUpperCase())) ?? null;
  }
  getClientRects() { return [1]; }
}

function page(count, alreadyLoaded = []) {
  const section = new El('section', 'slides');
  const track = new El('div', 'slides-track');
  section.append(track);
  for (let i = 0; i < count; i++) {
    const fig = new El('figure', 'slide');
    const img = new El('img');
    img.setAttribute('src', `/p${i}.webp`);
    img.setAttribute('srcset', `/p${i}-500.webp 500w, /p${i}-1000.webp 1000w`);
    img.complete = alreadyLoaded.includes(i);
    img.naturalWidth = img.complete ? 1000 : 0;
    img.decode = () => Promise.resolve();
    fig.append(img);
    track.append(fig);
  }
  const document = {
    querySelectorAll: (sel) => (sel === '.slides' ? [section] : []),
    createElement: (tag) => new El(tag),
    addEventListener() {},
    hidden: false,
  };
  const context = {
    document,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    setTimeout: () => 0, // the fade timers don't matter here; decode() settles each wait
    clearTimeout() {},
    setInterval: () => 0,
    clearInterval() {},
    Promise,
  };
  vm.runInNewContext(readFileSync(join(root, 'slideshow', 'block.js'), 'utf8'), context);
  const slides = track.children;
  const button = (cls) => section.querySelector(`.${cls}`);
  return { section, slides, img: (i) => slides[i].querySelector('img'), button };
}

const settle = () => new Promise((r) => setImmediate(r));

test('slideshow block.js: only the first picture loads with the page', () => {
  const { img } = page(5);
  assert.equal(img(0).getAttribute('src'), '/p0.webp');
  assert.ok(img(0).getAttribute('srcset'));
  for (const i of [1, 2, 3, 4]) {
    assert.equal(img(i).getAttribute('src'), null, `picture ${i} has no src yet`);
    assert.equal(img(i).getAttribute('srcset'), null, `picture ${i} has no srcset yet`);
    assert.equal(img(i).dataset.src, `/p${i}.webp`);
    assert.match(img(i).dataset.srcset, /1000w/);
  }
});

test('slideshow block.js: next loads the picture it shows and the one after', async () => {
  const { img, slides, button } = page(5);
  button('slides-next').fire('click');
  await settle();
  assert.ok(slides[1].classList.contains('is-active'));
  assert.equal(img(1).getAttribute('src'), '/p1.webp');
  assert.match(img(1).getAttribute('srcset'), /p1-1000/);
  assert.equal(img(1).dataset.src, undefined);
  assert.equal(img(2).getAttribute('src'), '/p2.webp', 'the following picture is fetched ahead');
  assert.equal(img(3).getAttribute('src'), null);
});

test('slideshow block.js: previous from the first wraps to the last and loads it', async () => {
  const { img, slides, button } = page(5);
  button('slides-prev').fire('click');
  await settle();
  assert.ok(slides[4].classList.contains('is-active'));
  assert.equal(img(4).getAttribute('src'), '/p4.webp');
});

test('slideshow block.js: pointer over the slideshow fetches the next picture', () => {
  const { section, img } = page(5);
  section.fire('pointerenter');
  assert.equal(img(1).getAttribute('src'), '/p1.webp');
  assert.equal(img(2).getAttribute('src'), null);
});

test('slideshow block.js: a picture that already loaded is left alone', () => {
  // e.g. the browser had it cached and finished before the script ran
  const { img } = page(4, [2]);
  assert.equal(img(2).getAttribute('src'), '/p2.webp');
  assert.equal(img(2).dataset.src, undefined);
  assert.equal(img(3).getAttribute('src'), null);
});

test('slideshow block.js: one picture is not a slideshow and is left alone', () => {
  const { img } = page(1);
  assert.equal(img(0).getAttribute('src'), '/p0.webp');
});
