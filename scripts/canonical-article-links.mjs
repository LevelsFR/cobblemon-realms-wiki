import path from 'node:path';

// Match the canonical routes served by Cloudflare's auto-trailing-slash mode.
export function canonicalHtmlPath(relativePath) {
  const urlPath = '/' + relativePath.split(path.sep).join('/');
  if (urlPath === '/index.html') return '/';
  if (urlPath.endsWith('/index.html')) return urlPath.slice(0, -'index.html'.length);
  return urlPath.replace(/\.html$/i, '');
}

export function normalizeMarkdownHref(href, sourceDir) {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href)) return href;
  const split = href.search(/[?#]/);
  const target = split < 0 ? href : href.slice(0, split);
  if (!target) return href;
  const suffix = split < 0 ? '' : href.slice(split);
  const resolved = path.posix.normalize(target.startsWith('/') ? target : path.posix.join(sourceDir, target));
  const converted = /\.md$/i.test(resolved)
    ? resolved.replace(/README\.md$/i, 'index.html').replace(/\.md$/i, '.html')
    : resolved;
  return `${converted.startsWith('/') ? converted : `/${converted}`}${suffix}`;
}

// Work from real generated paths, preserving case and directory indexes.
export function articlePathMap(htmlPaths, canonicalPath) {
  const aliases = new Map();
  for (const htmlPath of htmlPaths) {
    const canonical = canonicalPath(htmlPath);
    aliases.set('/' + htmlPath, canonical);
    if (canonical.endsWith('/') && canonical !== '/') {
      aliases.set(canonical.slice(0, -1), canonical);
      aliases.set(canonical + 'index', canonical);
    }
  }
  return aliases;
}

export function rewriteArticleLinks(html, sourcePath, siteOrigin, aliases, onRewrite = () => {}) {
  const article = /(<article\b[^>]*>)([\s\S]*?)(<\/article>)/i;
  // Skip comments and raw-text elements, including displayed HTML examples.
  const anchors = /<!--[\s\S]*?-->|<(script|style|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>|<a(?=\s|>)([^"'<>]*(?:"[^"]*"[^"'<>]*|'[^']*'[^"'<>]*)*)>/gi;
  const attributes = /([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s=]+)))?/g;
  return html.replace(article, (_, open, content, close) => {
    const updated = content.replace(anchors, (tag, rawElement, rawAttrs) => {
      if (!rawAttrs) return tag;
      const parsed = [...rawAttrs.matchAll(attributes)];
      if (parsed.some((attr) => attr[1].toLowerCase() === 'download')) return tag;
      const href = parsed.find((attr) => attr[1].toLowerCase() === 'href');
      const value = href?.[2] ?? href?.[3] ?? href?.[4];
      if (!value) return tag;
      const cut = value.search(/[?#]/);
      const target = cut < 0 ? value : value.slice(0, cut);
      if (!target) return tag;
      let url;
      try {
        url = new URL(target, new URL(sourcePath, siteOrigin));
      } catch {
        return tag;
      }
      if (url.origin !== siteOrigin || url.username || url.password) return tag;
      const canonical = aliases.get(url.pathname);
      if (!canonical || url.pathname === canonical) return tag;
      const suffix = cut < 0 ? '' : value.slice(cut);
      const next = canonical + suffix;
      onRewrite(value, next);
      const offset = href.index + href[0].length - value.length - (href[4] === undefined ? 1 : 0);
      return '<a' + rawAttrs.slice(0, offset) + next + rawAttrs.slice(offset + value.length) + '>';
    });
    return open + updated + close;
  });
}
