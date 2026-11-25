// The site-side code in each render.mjs: what it does to rendered HTML or Markdown, and what its
// check() reports for tools/check-site.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newTabRules, check as checkNewTab, NEW_TAB_NOTE } from '../newtab/render.mjs';
import { normalizeSpace, spaceRule } from '../space/render.mjs';
import { slideshows, hasSlides, check as checkSlides, SLIDES_MARK } from '../slideshow/render.mjs';

const tabs = newTabRules(['example.org', 'www.preview.example.com']);
const NEW = ' target="_blank" rel="noopener"';

test('newtab: which links open in a new tab', () => {
  const cases = {
    '/about': false,
    '#top': false,
    'mailto:a@example.net': false,
    'https://example.org/x': false,
    'https://www.example.org/x': false,
    'https://preview.example.com': false,
    '//EXAMPLE.ORG/x': false,
    'https://other.net': true,
    'http://other.net:8080/x': true,
    '/files/menu.pdf': true,
    '/files/menu.PDF?v=2': true,
    '/about#new-tab': true,
    'https://other.net#same-tab': false,
    '/menu.pdf#same-tab': false,
    '': false,
  };
  for (const [href, want] of Object.entries(cases)) assert.equal(tabs.opensNewTab(href), want, href);
  assert.equal(tabs.opensNewTab(undefined), false);
});

test('newtab: template helpers', () => {
  assert.equal(tabs.tabHref('/a#new-tab'), '/a');
  assert.equal(tabs.tabHref('/a#same-tab'), '/a');
  assert.equal(tabs.tabHref('/a#section'), '/a#section', 'other #anchors stay');
  assert.deepEqual(tabs.tabAttrs('https://other.net'), { target: '_blank', rel: 'noopener' });
  assert.deepEqual(tabs.tabAttrs('/a'), {});
});

test('newtab: rewrites links in finished HTML', () => {
  const note = `<span class="visually-hidden">${NEW_TAB_NOTE}</span>`;
  assert.equal(tabs.newTabLinks('<a href="/about#new-tab">About</a>'), `<a href="/about"${NEW}>About${note}</a>`);
  assert.equal(tabs.newTabLinks('<a href="https://other.net">x</a>'), `<a href="https://other.net"${NEW}>x${note}</a>`);
  assert.equal(tabs.newTabLinks('<a href="https://other.net#same-tab">x</a>'), '<a href="https://other.net">x</a>');
  assert.equal(tabs.newTabLinks('<a href="/a">a</a>'), '<a href="/a">a</a>');
  const kept = '<a href="https://other.net" target="_self">x</a>';
  assert.equal(tabs.newTabLinks(kept), kept, 'a link that already has a target is left alone');
  assert.equal(tabs.newTabLinks('<a name="x">y</a>'), '<a name="x">y</a>', 'a link without href is left alone');
  const two = tabs.newTabLinks('<p><a href="/a">a</a> and <a class="c" href="/b.pdf"><em>b</em></a></p>');
  assert.equal(two, `<p><a href="/a">a</a> and <a class="c" href="/b.pdf"${NEW}><em>b</em>${note}</a></p>`);
});

test('newtab: check() finds markers left in the built page', () => {
  assert.deepEqual(checkNewTab('<a href="/a">a</a>', '/p'), []);
  const found = checkNewTab('<a href="/a#new-tab">a</a><a href="/b#SAME-TAB">b</a>', '/p');
  assert.equal(found.length, 2);
  assert.match(found[0], /^\/p: /);
  assert.deepEqual(checkNewTab(tabs.newTabLinks('<a href="/a#new-tab">a</a>'), '/p'), [], 'nothing left after newTabLinks');
});

test('space: normalizeSpace() cleans every way &nbsp; gets written', () => {
  for (const line of ['&nbsp;', '&nbsp', '\\&nbsp;', '&amp;nbsp;', '  &NBSP;  ', '\t\\&amp;nbsp\t']) {
    assert.equal(normalizeSpace(`One\n\n${line}\n\nTwo`), 'One\n\n&nbsp;\n\nTwo', JSON.stringify(line));
  }
  assert.equal(normalizeSpace('a &nbsp; b'), 'a &nbsp; b', 'only a line on its own changes');
  assert.equal(normalizeSpace('\\&nbsp; and more'), '\\&nbsp; and more');
});

test('space: spaceRule empties a paragraph holding only &nbsp;', () => {
  const run = (children) => {
    let replaced = null;
    spaceRule.paragraph({ type: 'paragraph', children }, { replaceNode: (_old, n) => { replaced = n; } });
    return replaced;
  };
  const NBSP = ' ';
  const empty = { type: 'paragraph', children: [{ type: 'text', value: NBSP }] };
  assert.equal(spaceRule.name, 'block-space');
  assert.deepEqual(run([{ type: 'text', value: '&nbsp;' }]), empty);
  assert.deepEqual(run([{ type: 'text', value: NBSP }]), empty, 'already turned into the character');
  assert.deepEqual(run([{ type: 'text', value: ' &nbsp; ' }]), empty);
  assert.deepEqual(run([{ type: 'text', value: '&nbsp' }]), empty);
  assert.equal(run([{ type: 'text', value: 'words' }]), null);
  assert.equal(run([{ type: 'strong', children: [] }]), null);
  assert.equal(run([]), null);
});

const img = (src, alt, title) => `<img src="${src}" alt="${alt}"${title ? ` title="${title}"` : ''}>`;

test('slideshow: slideshows() builds the strip', () => {
  const html = `<p>Before</p><div class="slides slides-medium" data-auto="6"><p>${img('/a.jpg', 'A', 'Cap A')}</p><p>${img('/b.jpg', 'B')}</p><p>stray text</p></div><p>After</p>`;
  assert.equal(slideshows(html),
    '<p>Before</p><section class="slides slides-medium" data-slideshow data-auto="6" aria-label="Slideshow, 2 pictures">'
    + '<div class="slides-track" tabindex="0">'
    + '<figure class="slide"><img src="/a.jpg" alt="A"><figcaption>Cap A</figcaption></figure>'
    + '<figure class="slide"><img src="/b.jpg" alt="B"></figure>'
    + '</div></section><p>After</p>');
});

test('slideshow: options, limits and empty blocks', () => {
  const plain = slideshows(`<div class="slides">${img('/a.jpg', 'A')}</div>`);
  assert.ok(plain.startsWith('<section class="slides" data-slideshow aria-label="Slideshow, 1 picture">'), plain);
  assert.ok(slideshows(`<div class="slides" data-auto="60">${img('/a.jpg', 'A')}</div>`).includes('data-auto="10"'));
  assert.ok(slideshows(`<div class="slides" data-auto="1">${img('/a.jpg', 'A')}</div>`).includes('data-auto="3"'));
  assert.equal(slideshows('<div class="slides"><p>no pictures</p></div>'), '', 'a block without pictures disappears');
  const other = '<div class="slideshow">x</div><div class="note">y</div>';
  assert.equal(slideshows(other), other, 'other divs are left alone');
  const two = slideshows(`<div class="slides">${img('/a.jpg', 'A')}</div><div class="slides slides-small">${img('/b.jpg', 'B')}</div>`);
  assert.equal(two.match(/<section /g).length, 2, 'every slideshow on the page');
});

test('slideshow: hasSlides()', () => {
  assert.equal(hasSlides('<p>x</p>', undefined, `<section ${SLIDES_MARK}>`), true);
  assert.equal(hasSlides('<p>x</p>', null), false);
  assert.equal(hasSlides(), false);
});

test('slideshow: check() warns about missing descriptions and one-picture slideshows', () => {
  const good = slideshows(`<div class="slides">${img('/a.jpg', 'A')}${img('/b.jpg', 'B')}</div>`);
  assert.deepEqual(checkSlides(good, '/p'), []);
  const blank = slideshows(`<div class="slides">${img('/a.jpg', ' ')}${img('/b.jpg', '')}${img('/c.jpg', 'C')}</div>`);
  assert.deepEqual(checkSlides(blank, '/p'), ['/p: slideshow has 2 picture(s) without a description (alt text)']);
  const one = slideshows(`<div class="slides">${img('/a.jpg', 'A')}</div>`);
  assert.deepEqual(checkSlides(one, '/p'), ['/p: slideshow has only 1 picture; add more or use a plain picture']);
});
