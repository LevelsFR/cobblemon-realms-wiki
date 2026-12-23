import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { localizeRepositoryImages, prepareArticleImages } from './article-images.mjs';
import { addSectionAnchors } from './article-headings.mjs';

assert.equal(addSectionAnchors('<h3>✨ Évoli</h3><h3>Évoli</h3>'), '<h3 id="evoli">✨ Évoli</h3><h3 id="evoli-2">Évoli</h3>');

const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'wiki-images-'));
try {
  fs.mkdirSync(path.join(fixture, 'imgwiki'));
  fs.writeFileSync(path.join(fixture, 'imgwiki', 'sample.png'), 'fixture');
  const base = 'https://raw.githubusercontent.com/LevelsCraft7/cobblemon-realms-wiki/refs/heads/main/';
  assert.equal(localizeRepositoryImages(base + 'imgwiki/sample.png', fixture), '/imgwiki/sample.png');
  assert.equal(localizeRepositoryImages(base + 'imgwiki/missing.png', fixture), base + 'imgwiki/missing.png');
  assert.equal(localizeRepositoryImages(base + '../outside.png', fixture), base + '../outside.png');
  const images = prepareArticleImages('<img src="a"><img src="b"><img src="c"><img src="d"><img src="e" loading="eager">');
  assert.match(images, /<img decoding="async" loading="lazy" src="d">/);
  assert.match(images, /<img decoding="async" src="e" loading="eager">/);
  assert.equal((images.match(/loading="lazy"/g) || []).length, 1);
  const png = Buffer.alloc(24);
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(png);
  png.write('IHDR', 12);
  png.writeUInt32BE(32, 16);
  png.writeUInt32BE(64, 20);
  fs.writeFileSync(path.join(fixture, 'imgwiki', 'sample.png'), png);
  const gif = Buffer.alloc(10);
  gif.write('GIF89a');
  gif.writeUInt16LE(48, 6);
  gif.writeUInt16LE(24, 8);
  fs.writeFileSync(path.join(fixture, 'imgwiki', 'sample.gif'), gif);
  const sized = prepareArticleImages('<img src="../imgwiki/sample.png"><img src="/imgwiki/sample.gif">' +
    '<img src="/imgwiki/sample.png" width="10"><img src="https://example.com/sample.png">' +
    '<img src="/imgwiki/sample.gif" height="12">', fixture, 'guide/page.html');
  assert.match(sized, /width="32" height="64"[^>]*src="\.\.\/imgwiki\/sample.png"/);
  assert.match(sized, /width="48" height="24"[^>]*src="\/imgwiki\/sample.gif"/);
  assert.match(sized, /<img height="20" decoding="async" src="\/imgwiki\/sample.png" width="10">/);
  assert.match(sized, /<img decoding="async" loading="lazy" src="https:\/\/example.com\/sample.png">/);
  assert.match(sized, /<img width="24"[^>]*src="\/imgwiki\/sample.gif" height="12">/);
} finally {
  fs.rmSync(fixture, { recursive: true, force: true });
}

const dist = path.resolve('dist');
for (const locale of ['', 'fr-FR/']) {
  const page = fs.readFileSync(path.join(dist, locale, 'pokemons-exclusives/baby-legends.html'), 'utf8');
  const article = page.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1];
  assert.ok(article, 'Baby Legends article missing');
  assert.match(page, /<title>[^<]*Baby Legends[^<]*Cobblemon[^<]*<\/title>/);
  assert.match(page, /<meta name="description" content="[^"]*Baby Legends[^"]*">/);
  assert.doesNotMatch(page, /<meta name="description" content="(?:Source verified|Source vérifiée)/);
  assert.doesNotMatch(article, /raw\.githubusercontent\.com\/(?:LevelsCraft7|LevelsFR)\/cobblemon-realms-wiki/);
  assert.ok((article.match(/loading="lazy"/g) || []).length >= 70, 'Long guides should defer offscreen images');
  const anchors = [...article.matchAll(/<h3 id="([^"]+)"/g)].map((match) => match[1]);
  const links = [...article.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);
  assert.equal(anchors.length, 29);
  assert.match(page, locale ? /Écaille de Dragon/ : /Dragon Scale/);
  assert.equal(new Set(anchors).size, anchors.length);
  for (const id of anchors) assert.ok(links.includes(id), 'Missing index link for ' + id);
  for (const id of links) assert.ok(anchors.includes(id), 'Missing section for ' + id);
  for (const [, url] of article.matchAll(/<img\b[^>]*\bsrc="(\/imgwiki\/[^"]+)"/gi)) {
    const file = path.join(dist, decodeURIComponent(url.split(/[?#]/)[0]));
    assert.ok(fs.existsSync(file), 'Missing bundled image ' + url);
  }

  const home = fs.readFileSync(path.join(dist, locale, 'index.html'), 'utf8');
  assert.ok(home.includes('href="/' + locale + 'pokemons-exclusives/baby-legends"'), 'Home must link to the canonical guide');
}
console.log('Indexing recovery checks passed for both languages.');
