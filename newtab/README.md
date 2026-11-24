# Link in a new tab (`newtab`) 1.0.0

A link on its own line that opens in a new tab, plus the site-wide new-tab rule. Level 0,
build-time only.

## Markdown it writes

`[Words to click](/address#new-tab)` on a line of its own. In a sentence, the editor can type
`#new-tab` (or `#same-tab`) at the end of any address in the normal Link box.

## The rule it brings

| Link | Opens in |
|---|---|
| Another website | New tab (unless the address ends in `#same-tab`) |
| A PDF | New tab (unless `#same-tab`) |
| A page on this site | This tab (unless `#new-tab`) |

New-tab links get a hidden " (opens in a new tab)" for screen readers. The markers never reach the
published page.

## Adding it to a site

- Editor: `editor.js` as in [the main README](../README.md).
- Site: `newTabRules([...the site's host names...])` once, then `newTabLinks(html)` at the end of
  the step that finishes rendered Markdown, and `tabHref()`/`tabAttrs()` on links in templates
  (buttons, file lists). List the preview host as well as the live domain, and update the list
  at cutover.
- `check()` into `tools/check-site.mjs`.
- The site's stylesheet needs a `.visually-hidden` class for the screen-reader text, if it has
  none yet:

  ```css
  .visually-hidden {
    position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
    overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
  }
  ```

## For the editing guide

> **Links that open in a new tab.** Links to other websites and to PDFs open in a new tab by
> themselves. To make a link to one of this site's pages open in a new tab, choose
> **+ (Insert) > Link in a new tab**, or add `#new-tab` to the end of the address in the Link box.
> To keep an outside link in the same tab, add `#same-tab`.

## Test steps

1. Insert one; the preview shows the link with ↗.
2. On the site: it opens in a new tab and the address has no `#new-tab`; an outside link and a PDF
   open in a new tab; an outside link with `#same-tab` doesn't.
3. Screen reader (or the accessibility tree): new-tab links say "opens in a new tab".

## Changes

- 1.0.0 (2026-11-24): first published here, from a client site; the site's host names became a
  setting (`newTabRules()`); `check()` added.
