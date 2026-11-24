// Block "slideshow" 1.1.0: site side.
// Turns each <div class="slides"> in rendered Markdown into a strip of <figure>s that block.js makes
// into a cross-fade with buttons. Each picture's title is its caption. Anything other than pictures
// inside the block is dropped. Options on the wrapper are carried to the <section>: a size class
// (slides-medium, slides-small) and data-auto="5" (turns every 5 seconds, 3 to 10, with Pause).
//
// Call slideshows(html) BEFORE the site's image step (which swaps each <img> for a resized one), so
// the slides get optimized images too. Load block.js only where hasSlides(...) is true.

export const SLIDES_MARK = 'data-slideshow';

const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? '';

export function slideshows(html) {
  return html.replace(/<div class="slides(?: slides-(medium|small))?"(?: data-auto="(\d+)")?>([\s\S]*?)<\/div>/g, (_m, size, auto, inner) => {
    const pictures = inner.match(/<img [^>]*>/g) ?? [];
    if (!pictures.length) return '';
    const figures = pictures.map((tag) => {
      const caption = attr(tag, 'title');
      const img = tag.replace(/\stitle="[^"]*"/, '');
      return `<figure class="slide">${img}${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;
    });
    const label = `Slideshow, ${pictures.length} picture${pictures.length === 1 ? '' : 's'}`;
    const cls = `slides${size ? ` slides-${size}` : ''}`;
    const seconds = auto ? ` data-auto="${Math.min(10, Math.max(3, parseInt(auto, 10)))}"` : '';
    return `<section class="${cls}" ${SLIDES_MARK}${seconds} aria-label="${label}"><div class="slides-track" tabindex="0">${figures.join('')}</div></section>`;
  });
}

/** Does any of this finished HTML hold a slideshow (so the page needs block.js)? */
export const hasSlides = (...html) => html.some((h) => h?.includes(SLIDES_MARK));

/** For tools/check-site.mjs: every picture needs a description, and one picture isn't a slideshow. */
export function check(html, pageUrl) {
  const warnings = [];
  for (const m of html.matchAll(/<section class="slides[^"]*"[^>]*>([\s\S]*?)<\/section>/g)) {
    const imgs = m[1].match(/<img [^>]*>/g) ?? [];
    const blank = imgs.filter((t) => !/\salt="[^"]*\S[^"]*"/.test(t)).length;
    if (blank) warnings.push(`${pageUrl}: slideshow has ${blank} picture(s) without a description (alt text)`);
    if (imgs.length < 2) warnings.push(`${pageUrl}: slideshow has only ${imgs.length} picture; add more or use a plain picture`);
  }
  return warnings;
}
