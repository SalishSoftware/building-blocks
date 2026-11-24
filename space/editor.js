// Block "space" 1.0.0.
// Insert > "Extra space": one blank line's worth of space between paragraphs. Writes &nbsp; on a
// line of its own, which the site turns into an empty paragraph (render.mjs). Typing it by hand in
// the normal view doesn't work, because the editor escapes it.
(() => {
  CMS.registerEditorComponent({
    id: 'space',
    label: 'Extra space',
    fields: [],
    pattern: /^&nbsp;?$/m,
    fromBlock: () => ({}),
    toBlock: () => '&nbsp;',
    toPreview: () => '<p>&nbsp;</p>',
  });
})();
