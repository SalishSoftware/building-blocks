// Every block folder: block.json is complete and agrees with its files, and the editor component
// writes Markdown that it reads back unchanged (the editor relies on that round trip).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const blocks = readdirSync(root, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(root, d.name, 'block.json')))
  .map((d) => d.name);

/** Runs a block's editor.js against a stand-in CMS and returns the component it registers. */
export function loadEditor(id) {
  let component;
  const CMS = { registerEditorComponent: (c) => { component = c; } };
  vm.runInNewContext(readFileSync(join(root, id, 'editor.js'), 'utf8'), { CMS }, { filename: `${id}/editor.js` });
  return component;
}

/** Writes the data as Markdown, finds it again with the pattern, and reads it back. */
function roundTrip(c, data) {
  const md = c.toBlock(data);
  const m = c.pattern.exec(md);
  assert.ok(m, `pattern doesn't match what toBlock wrote:\n${md}`);
  assert.equal(m[0], md, 'pattern matches only part of what toBlock wrote');
  return { md, back: c.fromBlock(m) };
}

test('the repo has blocks', () => {
  assert.deepEqual(blocks.sort(), ['foldout', 'newtab', 'slideshow', 'space']);
});

for (const id of blocks) {
  test(`${id}: block.json`, () => {
    const b = JSON.parse(readFileSync(join(root, id, 'block.json'), 'utf8'));
    assert.equal(b.id, id, 'id is the folder name');
    for (const key of ['label', 'description', 'markdown', 'withoutJavaScript', 'author']) {
      assert.ok(typeof b[key] === 'string' && b[key].trim(), `${key} is filled in`);
    }
    assert.match(b.version, /^\d+\.\d+\.\d+$/, 'version is x.y.z');
    assert.equal(b.license, 'MIT');
    assert.ok(Array.isArray(b.fields) && Array.isArray(b.npm), 'fields and npm are lists');
    assert.ok(b.files.includes('editor.js'), 'files lists editor.js');
    assert.ok(existsSync(join(root, id, 'README.md')), 'README.md exists');
    for (const f of b.files) {
      assert.ok(existsSync(join(root, id, f)), `${f} exists`);
      const head = readFileSync(join(root, id, f), 'utf8').slice(0, 200);
      assert.ok(head.includes(`Block "${id}" ${b.version}`), `${f} starts with: Block "${id}" ${b.version}`);
    }
    const readme = readFileSync(join(root, id, 'README.md'), 'utf8');
    assert.match(readme, /^## Test steps$/m, 'README has Test steps');
    assert.ok(readme.includes(`${b.version} (`), `README Changes lists ${b.version}`);
  });

  test(`${id}: editor component`, () => {
    const c = loadEditor(id);
    assert.ok(c, 'editor.js registers a component');
    assert.equal(c.id, id, 'component id is the folder name');
    assert.ok(c.label && Array.isArray(c.fields), 'has a label and fields');
    for (const fn of ['fromBlock', 'toBlock', 'toPreview']) assert.equal(typeof c[fn], 'function', `has ${fn}`);
    assert.ok(Object.prototype.toString.call(c.pattern) === '[object RegExp]', 'pattern is a RegExp');
    assert.equal(typeof c.toPreview({}), 'string', 'previews empty data');
  });
}

test('foldout: round trip and defaults', () => {
  const c = loadEditor('foldout');
  const data = { summary: 'Hours', body: 'Open **daily**.\n\n- Mon\n- Tue' };
  const { md, back } = roundTrip(c, data);
  assert.deepEqual({ ...back }, data);
  assert.ok(md.startsWith('<details>\n<summary>Hours</summary>\n\n'), 'blank line before the body, so it renders as Markdown');
  assert.equal(c.toBlock({}), '<details>\n<summary>Heading</summary>\n\n\n\n</details>');
  assert.match(c.toPreview(data), /<details open><summary>Hours<\/summary><p>Open <b>daily<\/b>\.<\/p><ul><li>Mon<\/li><li>Tue<\/li><\/ul>/);
});

test('newtab: round trip, marker not doubled', () => {
  const c = loadEditor('newtab');
  const { md, back } = roundTrip(c, { text: 'Our menu', url: '/menu.pdf' });
  assert.equal(md, '[Our menu](/menu.pdf#new-tab)');
  assert.deepEqual({ ...back }, { text: 'Our menu', url: '/menu.pdf' });
  assert.equal(c.toBlock({ text: 'A', url: '/a#new-tab' }), '[A](/a#new-tab)');
  assert.equal(c.toBlock({ text: 'A', url: '/a#same-tab' }), '[A](/a#new-tab)');
  assert.equal(c.toBlock({ url: 'https://example.org' }), '[https://example.org](https://example.org#new-tab)');
  assert.ok(!c.toPreview({ text: '<b>', url: '"x' }).includes('<b>'), 'preview escapes the text');
});

test('space: round trip', () => {
  const c = loadEditor('space');
  const { md, back } = roundTrip(c, {});
  assert.equal(md, '&nbsp;');
  assert.deepEqual({ ...back }, {});
});

test('slideshow: round trip with size, timing, captions and awkward characters', () => {
  const c = loadEditor('slideshow');
  const data = {
    size: 'small', auto: true, seconds: 7,
    slides: [
      { src: '/img/a.jpg', alt: 'Dock at [dawn]', caption: 'Said "hi"' },
      { src: '/img/b c.jpg', alt: 'Ferry', caption: '' },
    ],
  };
  const { md, back } = roundTrip(c, data);
  assert.ok(md.startsWith('<div class="slides slides-small" data-auto="7">'), md);
  assert.ok(md.includes('(</img/b c.jpg>)'), 'an address with a space goes in <angle brackets>');
  assert.deepEqual(JSON.parse(JSON.stringify(back)), data);
});

test('slideshow: defaults and limits', () => {
  const c = loadEditor('slideshow');
  const one = { src: '/a.jpg', alt: 'A' };
  assert.ok(c.toBlock({ slides: [one] }).startsWith('<div class="slides">'), 'full size and no timing write a plain wrapper');
  assert.ok(c.toBlock({ slides: [one], auto: true, seconds: 60 }).includes('data-auto="10"'), 'seconds capped at 10');
  assert.ok(c.toBlock({ slides: [one], auto: true, seconds: 1 }).includes('data-auto="3"'), 'seconds at least 3');
  assert.ok(c.toBlock({ slides: [one], size: 'huge' }).startsWith('<div class="slides">'), 'unknown size is full');
  assert.ok(!c.toBlock({ slides: [one, { alt: 'no picture' }] }).includes('no picture'), 'a slide without a picture is dropped');
  const old = c.pattern.exec('<div class="slides">\n\n![A](/a.jpg)\n\n</div>');
  assert.deepEqual(JSON.parse(JSON.stringify(c.fromBlock(old))),
    { size: 'full', auto: false, seconds: 5, slides: [{ alt: 'A', src: '/a.jpg', caption: '' }] }, 'reads a 1.0 block');
});
