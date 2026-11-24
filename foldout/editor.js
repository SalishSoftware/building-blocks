// Block "foldout" 1.0.0.
// Insert > "Fold-out section": the editor fills in a heading and the text, and this writes the
// <details><summary> code the site shows as an accordion (styles: block.css). Typing that code in
// the editor's normal view doesn't work: the editor escapes it.
(() => {
  // Rough Markdown for the preview pane only (the site uses a full Markdown renderer):
  // paragraphs, lists, bold, italic and links.
  const preview = (md) => md.replace(/&/g, '&amp;').replace(/</g, '&lt;').split(/\n{2,}/).map((block) => {
    const inline = (t) => t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/(^|\W)[*_](.+?)[*_](?=\W|$)/g, '$1<i>$2</i>')
      .replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, '<a href="$2">$1</a>')
      .replace(/\\?\n/g, '<br>');
    const lines = block.split('\n');
    return lines.every((l) => /^\s*[-*+]\s/.test(l))
      ? `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-*+]\s/, ''))}</li>`).join('')}</ul>`
      : `<p>${inline(block)}</p>`;
  }).join('');

  CMS.registerEditorComponent({
    id: 'foldout',
    label: 'Fold-out section',
    fields: [
      { name: 'summary', label: 'Heading (always shown)', widget: 'string' },
      // Rich text, so the fold-out has its own toolbar (Bold, Italic, Link, lists).
      { name: 'body', label: 'Text (shown when opened)', widget: 'markdown' },
    ],
    pattern: /^<details>\s*<summary>([\s\S]*?)<\/summary>\s*([\s\S]*?)\s*<\/details>/,
    fromBlock: (m) => ({ summary: m[1].trim(), body: m[2].trim() }),
    toBlock: (d) => `<details>\n<summary>${(d.summary || 'Heading').trim()}</summary>\n\n${(d.body || '').trim()}\n\n</details>`,
    toPreview: (d) => `<details open><summary>${d.summary || ''}</summary>${preview(d.body || '')}</details>`,
  });
})();
