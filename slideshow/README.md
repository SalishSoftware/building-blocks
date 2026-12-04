# Slideshow (`slideshow`) 1.2.0

Pictures shown one at a time, in page text. Level 1: one script file, loaded only on pages that
have a slideshow.

## Markdown it writes

```markdown
<div class="slides slides-medium" data-auto="5">

![Ferry at the north end dock](/assets/photos/ferry.jpg "Optional caption")

![Trail sign at Island Center Forest](/assets/photos/sign.jpg)

</div>
```

One picture per paragraph (sites that turn single line breaks into `<br>` need the blank lines).
Size class and `data-auto` are optional; a 1.0 block is a plain `<div class="slides">` and still
reads. In any other Markdown tool it is a column of pictures.

## Adding it to a site

- Editor: `editor.js` as in [the main README](../README.md). The editor's media folder must hold the pictures.
- Site: in the step that finishes rendered Markdown, `html = slideshows(html)` **before** the image
  step (so slides get resized images), and on each page template:
  `{hasSlides(body, intro) && <script src="/js/blocks/slideshow.js" defer></script>}`
  (Astro needs `is:inline` on that tag so it stays a plain file reference.)
- Styles: `block.css`. Script: `block.js` to `public/js/blocks/slideshow.js`.
- `check()` into `tools/check-site.mjs`.
- The site this came from also has a home-page carousel and a collection slideshow in the same
  `carousel.js`. Those are that site's own and aren't part of this block.

## For the editing guide

> **Slideshow.** Choose **+ (Insert) > Slideshow**, then **Add picture** for each one, in the order
> they should show. Every picture needs a **Description**: a sentence saying what it shows, read
> aloud to blind visitors. A **Caption** is optional and shows under the picture. **Size** makes the
> slideshow narrower. Tick **Turn the pictures by itself** to have it change every few seconds;
> visitors get a Pause button, and it never moves for people whose devices ask for less motion.
> Keep important pictures elsewhere on the page too: many visitors only see the first one.

## Accessibility

- Region label "Slideshow, N pictures"; the count is announced politely as pictures change.
- Only the showing picture can be reached by Tab or a screen reader (`inert` on the others).
- Buttons are 44 px with names. Arrow keys work once the strip is focused.
- Turning by itself is opt-in, pauses on hover and keyboard focus, has Pause/Play, and is off under
  reduced motion (WCAG 2.2.2).
- `check()` warns on a picture with no description and on a one-picture slideshow.

## Test steps

1. Insert one with three pictures, a caption on one, Size medium; the preview lists them.
2. On the site: ‹ › change the picture and the count; swipe on a phone; arrow keys after Tab.
3. With Turn by itself: it turns, hover and keyboard focus pause it, Pause/Play works.
4. Reduced motion on: no fade, no turning, no Pause button.
5. JavaScript off: a strip that swipes and scrolls.
6. Both themes: buttons and the focus ring are visible. Phone width: medium/small go full width.
7. Remove a description: `check-site` warns.
8. Weight: with 5+ pictures, a phone-size load (DevTools Network, cache off) fetches only the first
   picture's file until the slideshow turns.

## Changes

- 1.2.0 (2026-12-04): loads only the picture on screen. The cross-fade stacks every slide in one
  spot, so `loading="lazy"` held nothing back and every picture downloaded with the page (on a
  client home page: 12 paintings, 1.6 MB on a phone; after the same fix 0.5 MB).
  `block.js` now moves each later picture's `src`/`srcset` into `data-` attributes before stacking,
  and loads one just before it shows, plus the next one, and on pointer-over or keyboard focus.
  Update a site by copying `block.js`; give its script address a `?v=` so browsers take the new file.
- 1.1.0 (2026-11-24): first published here, from a client site (where it was 1.0 on 2026-11-21,
  then Size and Turn by itself). Changes from that site: home-page carousel code left out; `.prose` scoping
  dropped from the image rules; CSS variables get fallbacks; `check()` and `hasSlides()` exported.
