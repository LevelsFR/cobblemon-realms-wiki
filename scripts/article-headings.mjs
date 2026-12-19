// Match the wiki's client-side section-link slugs while making links work before JavaScript runs.
export function addSectionAnchors(html) {
  const used = new Set();
  return html.replace(/<h3>([\s\S]*?)<\/h3>/gi, (_, content) => {
    const text = content.replace(/<[^>]*>/g, ' ');
    const base = text.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section';
    let id = base;
    let suffix = 2;
    while (used.has(id)) id = base + '-' + suffix++;
    used.add(id);
    return '<h3 id="' + id + '">' + content + '</h3>';
  });
}
