// Block "newtab" 1.0.0: site side.
// Outside websites and PDFs open in a new tab; any other link does too when its address ends in
// #new-tab (Insert > "Link in a new tab" writes that), and #same-tab keeps an outside link or PDF in
// this tab. Screen readers hear "opens in a new tab" (WCAG technique G201). rel is noopener only, so
// linked sites still see that visits came from this site.
//
// Use: const tabs = newTabRules(['example.org', 'preview.example.com']);
//      html = tabs.newTabLinks(html);              // in the step that finishes rendered Markdown
//      <a href={tabs.tabHref(h)} {...tabs.tabAttrs(h)}>   // in templates
// The site needs a .visually-hidden class (README.md, "Adding it to a site", has one).

const TAB_TAG = /#(new|same)-tab$/i;
export const NEW_TAB_NOTE = ' (opens in a new tab)';

/** ownHosts: the site's own host names (live domain and preview), with or without "www.". */
export function newTabRules(ownHosts) {
  const own = new Set(ownHosts.map((h) => h.toLowerCase().replace(/^www\./, '')));

  /** Should this address open in a new tab? */
  const opensNewTab = (href) => {
    if (!href) return false;
    const tag = href.match(TAB_TAG)?.[1]?.toLowerCase();
    if (tag) return tag === 'new';
    if (/\.pdf(?:[?#]|$)/i.test(href)) return true;
    const outside = href.match(/^(?:https?:)?\/\/([^/:?#]+)/i);
    return !!outside && !own.has(outside[1].toLowerCase().replace(/^www\./, ''));
  };

  /** The address without its #new-tab or #same-tab marker. */
  const tabHref = (href) => href.replace(TAB_TAG, '');

  /** target/rel for a link in a template: {...tabAttrs(href)}. */
  const tabAttrs = (href) => (opensNewTab(href) ? { target: '_blank', rel: 'noopener' } : {});

  /** Rewrites every <a> in finished HTML. Links that already have a target are left alone. */
  const newTabLinks = (html) => html.replace(/<a ([^>]*)>([\s\S]*?)<\/a>/g, (whole, attrs, label) => {
    const href = attrs.match(/\bhref="([^"]*)"/)?.[1];
    if (!href || /\btarget=/.test(attrs)) return whole;
    const clean = attrs.replace(`href="${href}"`, `href="${tabHref(href)}"`);
    if (!opensNewTab(href)) return `<a ${clean}>${label}</a>`;
    return `<a ${clean} target="_blank" rel="noopener">${label}<span class="visually-hidden">${NEW_TAB_NOTE}</span></a>`;
  });

  return { opensNewTab, tabHref, tabAttrs, newTabLinks };
}

/** For tools/check-site.mjs: a #new-tab or #same-tab marker that reached the built page. */
export function check(html, pageUrl) {
  return [...html.matchAll(/\shref="[^"]*#(?:new|same)-tab"/gi)]
    .map(() => `${pageUrl}: a link still ends in #new-tab or #same-tab (newTabLinks() didn't run on it)`);
}
