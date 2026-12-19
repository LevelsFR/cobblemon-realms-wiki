import fs from 'node:fs';
import path from 'node:path';

// Serve images already included in the repository from the wiki's own static assets.
const repositoryImage = /https:\/\/raw\.githubusercontent\.com\/(?:LevelsCraft7|LevelsFR)\/cobblemon-realms-wiki\/(?:refs\/heads\/main|main)\/([^\s)"'<>?#]+\.(?:png|jpe?g|gif|webp|svg|avif))(?=[\s)"'<>?#]|$)/gi;

export function localizeRepositoryImages(source, root) {
  return source.replace(repositoryImage, (url, relativeUrl) => {
    let relative;
    try {
      relative = decodeURIComponent(relativeUrl);
    } catch {
      return url;
    }

    const file = path.resolve(root, relative);
    const fromRoot = path.relative(root, file);
    if (!fromRoot || fromRoot.startsWith('..' + path.sep) || path.isAbsolute(fromRoot)) return url;
    try {
      if (!fs.statSync(file).isFile()) return url;
    } catch {
      return url;
    }

    return '/' + relativeUrl;
  });
}

// Keep the first visible images eager and defer the rest of long illustrated guides.
export function prepareArticleImages(html) {
  let index = 0;
  return html.replace(/<img\b[^>]*>/gi, (image) => {
    const position = index++;
    const additions = [];
    if (!/\bdecoding\s*=/i.test(image)) additions.push('decoding="async"');
    if (position >= 3 && !/\bloading\s*=/i.test(image) && !/\bfetchpriority\s*=\s*["']?high\b/i.test(image)) {
      additions.push('loading="lazy"');
    }
    return additions.length ? image.replace(/^<img\b/i, '<img ' + additions.join(' ')) : image;
  });
}
