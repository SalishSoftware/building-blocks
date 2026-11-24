# Fold-out section (`foldout`) 1.0.0

A heading the visitor clicks to open or close the text under it. Level 0: HTML and CSS only.

## Markdown it writes

```markdown
<details>
<summary>Heading</summary>

Text in Markdown, as many paragraphs as needed.

</details>
```

The blank lines matter: they let the Markdown inside be rendered as Markdown. The site's renderer
must pass raw HTML through (Astro's default does).

## Adding it to a site

- Editor: `editor.js` as in [the main README](../README.md). Site: nothing to call; `<details>` renders as is.
- Styles: `block.css`. It is scoped to `.prose`; change that if the page text has another wrapper.

## For the editing guide

> **Fold-out section.** In the text, choose **+ (Insert) > Fold-out section**. Type the heading
> visitors always see, and the text they see when they click it. Use these for long answers, such
> as a list of questions, so the page stays short. To change one, click it in the editor.

## Accessibility

- `<summary>` is a button to screen readers and keyboard users with no extra code; Enter and
  Space open and close it. Browser find-in-page opens a closed section that holds the match.
- Don't put the only copy of vital information (phone numbers, deadlines) in a closed section.

## Test steps

1. Insert one in the editor; the preview shows the heading and text.
2. On the site: click, Enter and Space each open and close it; the + turns into a minus.
3. Reduced motion on: it opens at once, with no animation.
4. Both themes: the rule lines and the + are visible.

## Changes

- 1.0.0 (2026-11-24): first published here, from a client site; CSS variables get fallbacks; a
  reduced-motion rule added.
