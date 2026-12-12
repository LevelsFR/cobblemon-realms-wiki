import assert from 'node:assert/strict';
import { articlePathMap, normalizeMarkdownHref, rewriteArticleLinks } from './canonical-article-links.mjs';

export function verifyCanonicalArticleLinks(distPages, read, canonicalRoute, origin) {
  const aliases = articlePathMap(distPages, canonicalRoute);
  for (const file of distPages) {
    const html = read(file);
    const redirects = [];
    rewriteArticleLinks(html, canonicalRoute(file), origin, aliases, (old, next) => redirects.push([old, next]));
    assert.deepEqual(redirects, [], 'Avoidable editorial redirects in ' + file);
  }
}

const origin = 'https://wiki.cobblemon-realms.com';
const aliases = articlePathMap([
  'index.html', 'fr-FR/index.html', 'fr-FR/pokemon-forms/index.html',
  'fr-FR/mods-guides/CobbleSafari/bell_tower.html'
], (file) => '/' + (file.endsWith('index.html') ? file.slice(0, -'index.html'.length) : file.slice(0, -5)));

assert.equal(normalizeMarkdownHref('../pokemon-forms/README.md?view=full&n=2#objet#note', 'fr-FR/guides'),
  '/fr-FR/pokemon-forms/index.html?view=full&n=2#objet#note');
assert.equal(normalizeMarkdownHref('/fr-FR/README.md?view=full#objet', 'fr-FR/guides'),
  '/fr-FR/index.html?view=full#objet');
assert.equal(normalizeMarkdownHref('?panel=one#toc', 'fr-FR/guides'), '?panel=one#toc');
assert.equal(normalizeMarkdownHref('#toc#detail', 'fr-FR/guides'), '#toc#detail');
assert.equal(normalizeMarkdownHref('https://example.com/README.md?q=x#top', 'fr-FR/guides'),
  'https://example.com/README.md?q=x#top');

const fixture = [
  '<nav><a href="/fr-FR/index.html">Sidebar</a></nav>',
  '<article>',
  '<a title="Look > here" href="../../pokemon-forms/index.html?q=x&amp;n=1#%C3%A9tape">Forms</a>',
  "<a class='example' href='/fr-FR/index.html#top'>Accueil</a>",
  '<a href="/fr-FR/pokemon-forms">Index without trailing slash</a>',
  '<a href="/fr-FR/pokemon-forms/index">Directory index alias</a>',
  '<a href="bell_tower.html#bell#part">Nearby guide</a>',
  '<a href="/fr-FR/mods-guides/cobblesafari/bell_tower.html">Wrong case</a>',
  '<a href="/missing.html">Unknown target</a>',
  '<a href="/docs/admin-v8-editorial-workspace.html">Excluded page</a>',
  '<a href="/assets/help.html">HTML asset outside article map</a>',
  '<a href="/imgwiki/egg.png?width=128#media">Image</a>',
  '<a href="/fr-FR/index.html" download>Download the file</a>',
  '<a href="https://example.com/fr-FR/index.html">External</a>',
  '<a href="#bell">Current section</a>',
  '<img src="/fr-FR/index.html" alt="Example">',
  '<!-- <a href="/fr-FR/index.html">Comment</a> -->',
  '<script>const text = \'<a href="/fr-FR/index.html">Example</a>\';</script>',
  '</article>',
  '<footer><a href="/fr-FR/index.html">Footer</a></footer>'
];
const expected = [...fixture];
expected[2] = '<a title="Look > here" href="/fr-FR/pokemon-forms/?q=x&amp;n=1#%C3%A9tape">Forms</a>';
expected[3] = "<a class='example' href='/fr-FR/#top'>Accueil</a>";
expected[4] = '<a href="/fr-FR/pokemon-forms/">Index without trailing slash</a>';
expected[5] = '<a href="/fr-FR/pokemon-forms/">Directory index alias</a>';
expected[6] = '<a href="/fr-FR/mods-guides/CobbleSafari/bell_tower#bell#part">Nearby guide</a>';
assert.equal(rewriteArticleLinks(fixture.join('\n'), '/fr-FR/mods-guides/CobbleSafari/bell_tower', origin, aliases),
  expected.join('\n'));
assert.equal(rewriteArticleLinks('<article><a href="/index.html?x=1#top">Home</a></article>', '/', origin, aliases),
  '<article><a href="/?x=1#top">Home</a></article>');
