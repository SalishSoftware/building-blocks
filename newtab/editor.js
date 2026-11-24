// Block "newtab" 1.0.0.
// Insert > "Link in a new tab": a link on a line of its own that opens in a new tab. Writes the
// address with #new-tab on the end, which the site turns into a new-tab link and drops from the
// address (render.mjs). Links to other websites and PDFs open in a new tab without this; for a link
// inside a sentence, add #new-tab to the end of the address in the normal Link box.
(() => {
  CMS.registerEditorComponent({
    id: 'newtab',
    label: 'Link in a new tab',
    fields: [
      { name: 'text', label: 'Words to click', widget: 'string' },
      { name: 'url', label: 'Address (a page such as /about, or a full https:// address)', widget: 'string' },
    ],
    pattern: /^\[([^\]\n]+)\]\(([^)\s]+?)#new-tab\)$/m,
    fromBlock: (m) => ({ text: m[1], url: m[2] }),
    toBlock: (d) => `[${(d.text || d.url || 'Link').trim()}](${(d.url || '/').trim().replace(/#(new|same)-tab$/i, '')}#new-tab)`,
    toPreview: (d) => `<p><a href="${(d.url || '').replace(/"/g, '&quot;')}">${(d.text || d.url || '').replace(/</g, '&lt;')}</a> ↗</p>`,
  });
})();
