// Block "space" 1.0.0: site side.
// A line holding only &nbsp; becomes an empty paragraph, also when typed without the ';' or escaped
// by the editor as \&nbsp; or &amp;nbsp;, so it never shows as text.

/** For a string Markdown renderer (marked and the like): call on the Markdown before parsing. */
export const normalizeSpace = (markdown) =>
  markdown.replace(/^[ \t]*\\?&(?:amp;)?nbsp;?[ \t]*$/gim, '&nbsp;');

// For Astro's Sätteri processor: add to its rules (markdown.processor in astro.config.mjs).
// A paragraph holding only &nbsp; becomes an empty paragraph.
const SPACE = /^\s*(?:&nbsp;?| )\s*$/i;
export const spaceRule = {
  name: 'block-space',
  paragraph(node, ctx) {
    const kids = node.children ?? [];
    if (kids.length && kids.every((c) => c.type === 'text') && SPACE.test(kids.map((c) => c.value).join(''))) {
      ctx.replaceNode(node, { type: 'paragraph', children: [{ type: 'text', value: ' ' }] });
    }
  },
};
