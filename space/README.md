# Extra space (`space`) 1.0.0

One blank line's worth of space between paragraphs. Level 0, build-time only.

## Markdown it writes

`&nbsp;` on a line of its own, with blank lines around it.

## Adding it to a site

- Editor: `editor.js` as in [the main README](../README.md).
- Site, string renderer (`marked`): `spaced = normalizeSpace(text)` before parsing.
- Site, Astro's Sätteri processor: add `spaceRule` to the processor's rules (for example
  inside an `editorRules` list in `src/lib/markdown-rules.mjs`).

## For the editing guide

> **Extra space.** To add a gap between two paragraphs, put the cursor between them and choose
> **+ (Insert) > Extra space**. Pressing Enter twice doesn't add space; this does.

## Test steps

1. Insert one; the preview shows a gap.
2. On the site: the gap is there and no `&nbsp;` text shows, including after switching the editor
   to Markdown view and back (which escapes it as `\&nbsp;`).

## Changes

- 1.0.0 (2026-11-24): first published here, from a client site.
