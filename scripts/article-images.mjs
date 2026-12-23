import fs from 'node:fs';
import path from 'node:path';

// Serve images already included in the repository from the wiki's own static assets.
const repositoryImage = /https:\/\/raw\.githubusercontent\.com\/(?:LevelsCraft7|LevelsFR)\/cobblemon-realms-wiki\/(?:refs\/heads\/main|main)\/([^\s)"'<>?#]+\.(?:png|jpe?g|gif|webp|svg|avif))(?=[\s)"'<>?#]|$)/gi;
const dimensionsCache = new Map();

function localImageDimensions(image, root, pagePath) {
  const src = image.match(/\ssrc\s*=\s*(["'])(.*?)\1/i)?.[2];
  if (!src || !root || !pagePath) return null;

  try {
    const base = 'https://wiki.cobblemon-realms.com/' + pagePath.split('/').map(encodeURIComponent).join('/');
    const url = new URL(src, base);
    if (url.origin !== 'https://wiki.cobblemon-realms.com') return null;
    const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    const relative = path.relative(root, file);
    if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) return null;
    if (dimensionsCache.has(file)) return dimensionsCache.get(file);

    const header = Buffer.alloc(24);
    const fd = fs.openSync(file, 'r');
    let length;
    try { length = fs.readSync(fd, header, 0, header.length, 0); } finally { fs.closeSync(fd); }
    let width, height;
    if (length >= 24 && header.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) && header.toString('ascii', 12, 16) === 'IHDR') {
      width = header.readUInt32BE(16);
      height = header.readUInt32BE(20);
    } else if (length >= 10 && /^GIF8[79]a$/.test(header.toString('ascii', 0, 6))) {
      width = header.readUInt16LE(6);
      height = header.readUInt16LE(8);
    }
    const dimensions = width && height ? { width, height } : null;
    dimensionsCache.set(file, dimensions);
    return dimensions;
  } catch {
    return null;
  }
}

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
export function prepareArticleImages(html, root, pagePath) {
  let index = 0;
  return html.replace(/<img\b[^>]*>/gi, (image) => {
    const position = index++;
    const additions = [];
    const hasWidth = /\swidth\s*=/i.test(image);
    const hasHeight = /\sheight\s*=/i.test(image);
    if (!hasWidth || !hasHeight) {
      const dimensions = localImageDimensions(image, root, pagePath);
      if (dimensions && !hasWidth && !hasHeight) {
        additions.push(`width="${dimensions.width}" height="${dimensions.height}"`);
      } else if (dimensions && hasWidth && !hasHeight) {
        const width = Number(image.match(/\swidth\s*=\s*["']?(\d+)(?=["'\s/>])/i)?.[1]);
        if (width > 0) additions.push(`height="${Math.max(1, Math.round(width * dimensions.height / dimensions.width))}"`);
      } else if (dimensions && hasHeight && !hasWidth) {
        const height = Number(image.match(/\sheight\s*=\s*["']?(\d+)(?=["'\s/>])/i)?.[1]);
        if (height > 0) additions.push(`width="${Math.max(1, Math.round(height * dimensions.width / dimensions.height))}"`);
      }
    }
    if (!/\bdecoding\s*=/i.test(image)) additions.push('decoding="async"');
    if (position >= 3 && !/\bloading\s*=/i.test(image) && !/\bfetchpriority\s*=\s*["']?high\b/i.test(image)) {
      additions.push('loading="lazy"');
    }
    return additions.length ? image.replace(/^<img\b/i, '<img ' + additions.join(' ')) : image;
  });
}
