# Blocks

Small, reusable pieces that a site editor can put on a page from the
[Sveltia CMS](https://github.com/sveltia/sveltia-cms) editor's Insert menu, for static sites built
with [Astro](https://astro.build) (or any site that turns Markdown into HTML at build time). One
folder per block; copy the folders you want into your site.

| Block | Folder | Version | Level | What it does |
|---|---|---|---|---|
| Fold-out section | `foldout/` | 1.0.0 | 0 (HTML + CSS) | A heading that opens to show more text (`<details>`) |
| Extra space | `space/` | 1.0.0 | 0 | One blank line's worth of space between paragraphs |
| Link in a new tab | `newtab/` | 1.0.0 | 0 | A link that opens in a new tab, plus a site-wide new-tab rule with screen-reader text |
| Slideshow | `slideshow/` | 1.2.0 | 1 (one script file) | Pictures one at a time with previous/next, swipe, arrow keys and a "2 of 5" count; optional size and turning by itself with a Pause button. Without JavaScript, a sideways strip that swipes and scrolls |

**Levels:** 0 means the block is plain HTML and CSS after the build, with no script on the page.
1 means it adds one small script file, loaded only on pages that use the block.

All four were first built for a client site and then made general: the site's host names and
colors became settings or CSS variables with fallbacks.

## What every block folder holds

| File | Holds |
|---|---|
| `block.json` | id, label, version, level, editor fields, the Markdown it writes, files, npm dependencies, source, author, license, what it does without JavaScript |
| `editor.js` | `CMS.registerEditorComponent(...)` for Sveltia's Insert menu. Each is wrapped in its own function so several can load on one page |
| `render.mjs` | (when needed) Plain functions the site's Markdown step calls: turn the block's Markdown into finished HTML, plus a `check()` for a site check script |
| `block.css` | Styles. Colors and timing come from the site's own CSS variables, with fallbacks |
| `block.js` | (level 1 only) The one script, loaded only on pages that use the block |
| `README.md` | Text for the site's editing guide, accessibility notes, test steps, changes |

These blocks live inside Markdown text, so their "render" is a string step in the site's Markdown
pipeline, not a component.

## Adding a block to a site

1. Copy the folder to `src/blocks/<id>/` in the site's repo. Keep `block.json`: it records which
   version the site has.
2. Editor: copy `editor.js` to `public/admin/edit/blocks/<id>.js` (or wherever the CMS's
   `index.html` lives) and add `<script src="/admin/edit/blocks/<id>.js"></script>` after the
   `sveltia-cms.js` script tag.
3. Site: import from `render.mjs` into the step that turns Markdown into HTML. Each block's README
   gives the exact lines.
4. Styles: `@import` or paste `block.css` into the site's stylesheet.
5. Level 1: copy `block.js` to `public/js/blocks/<id>.js` and add it only on pages where the
   block's `hasBlock()` (or similar) is true, as `<script src=... defer>`. It is a file, not
   inline code, so a `script-src 'self'` Content Security Policy still holds.
6. If the site has a check script that reads the built pages, add the block's `check()`.
7. Add the README's "For the editing guide" text to the site's guide for editors.
8. Run the README's test steps, and note the block and version in the site's changelog.

## Changing a block

- Run `npm test` (Node 20 or later; nothing to install). It checks that each `block.json` matches
  its files, that each editor component reads back the Markdown it writes, and what each
  `render.mjs` does, and runs each page script (`block.js`) against a small fake page
  (`test/script.test.mjs`). GitHub runs it on every push and pull request. Add a test with each fix.
- Bump `version` in `block.json` (semver) and add a line under "Changes" in its README.
- **The Markdown a block writes is a public format.** Saved pages hold it. Changing it is a major
  version and needs a migration note; reading old forms should keep working.
- A copy changed for one site or theme keeps the block's `id` and records the version it started
  from, so the two can be compared later.

## Accessibility

Each block's README has an accessibility section and test steps. The aims: keyboard use, screen
reader text where something isn't obvious from sight, respect for reduced motion, and a sensible
page when JavaScript is off.

## Contributing

Fixes and new blocks are welcome as issues or pull requests. A new block needs a folder like the
others, with a `block.json`, an editor component, a README with editing-guide text and test steps,
and an MIT-compatible license for anything it includes.

## License

MIT; see `LICENSE`. Each block also records its license in `block.json`.
