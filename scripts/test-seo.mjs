import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { verifyCanonicalArticleLinks } from './test-canonical-article-links.mjs';
import './test-indexing-recovery.mjs';

const root = process.cwd();
const dist = path.join(root, 'dist');
const origin = 'https://wiki.cobblemon-realms.com';
assert.ok(!fs.existsSync(path.join(dist, '.wrangler')), 'The public build must exclude local Wrangler state and temporary bundles');

function read(relative) {
  const file = path.join(dist, relative);
  assert.ok(fs.existsSync(file), `Missing generated HTML: ${relative}`);
  return fs.readFileSync(file, 'utf8');
}

function checkMetadata(relative, canonical, locale) {
  const html = read(relative);
  assert.match(html, /<title>[^<]+<\/title>/, `Missing title in ${relative}`);
  assert.equal((html.match(/<link rel="canonical"/g) || []).length, 1, `Canonical must be unique: ${relative}`);
  assert.ok(html.includes(`<link rel="canonical" href="${origin}${canonical}">`), `Incorrect canonical: ${relative}`);
  const descriptions = [...html.matchAll(/<meta name="description" content="([^"]+)">/g)];
  assert.equal(descriptions.length, 1, `Meta description must be unique: ${relative}`);
  assert.ok(descriptions[0][1].length >= 50 && descriptions[0][1].length <= 250, `Unhelpful description: ${relative}`);
  for (const tag of ['og:type', 'og:site_name', 'og:title', 'og:description', 'og:url', 'og:locale']) {
    assert.ok(html.includes(`property="${tag}"`), `Missing ${tag}: ${relative}`);
  }
  for (const tag of ['twitter:card', 'twitter:title', 'twitter:description']) {
    assert.ok(html.includes(`name="${tag}"`), `Missing ${tag}: ${relative}`);
  }
  assert.ok(html.includes(`<meta property="og:locale" content="${locale}">`), `Wrong locale: ${relative}`);
  assert.ok(html.includes(`<meta property="og:url" content="${origin}${canonical}">`), `Wrong og:url: ${relative}`);
  return html;
}

for (const [enFile, frFile, enUrl, frUrl] of [
  ['index.html', 'fr-FR/index.html', '/', '/fr-FR/'],
  ['quests.html', 'fr-FR/quests.html', '/quests', '/fr-FR/quests'],
  ['mods-guides/worlds_and_dimensions/worlds_and_dimensions.html',
    'fr-FR/mods-guides/worlds_and_dimensions/worlds_and_dimensions.html',
    '/mods-guides/worlds_and_dimensions/worlds_and_dimensions',
    '/fr-FR/mods-guides/worlds_and_dimensions/worlds_and_dimensions']
]) {
  const en = checkMetadata(enFile, enUrl, 'en_US');
  const fr = checkMetadata(frFile, frUrl, 'fr_FR');
  for (const html of [en, fr]) {
    assert.ok(html.includes(`hreflang="en" href="${origin}${enUrl}"`), 'Missing reciprocal EN alternate');
    assert.ok(html.includes(`hreflang="fr" href="${origin}${frUrl}"`), 'Missing reciprocal FR alternate');
    assert.ok(html.includes(`hreflang="x-default" href="${origin}${enUrl}"`), 'Missing default language');
  }
}
// Home-only structured identity: one shared site identity, two localized pages.
for (const [file, lang, expectedTitle] of [
  ['index.html', 'en', 'Cobblemon Realms | Official Modpack Wiki by LevelsFR'],
  ['fr-FR/index.html', 'fr', 'Cobblemon Realms | Wiki officiel du modpack par LevelsFR']
]) {
  const html = read(file);
  assert.ok(html.includes('<title>' + expectedTitle + '</title>'), 'Missing distinctive homepage SEO title: ' + file);
  assert.ok(html.includes('name="description"') && html.includes('LevelsFR'), 'Missing official author in homepage description');
  assert.ok(html.includes('modpacks/cobblemon-realms-lite'), 'Missing official Lite download on homepage');
  assert.ok(html.includes('modpacks/cobblemon-realms'), 'Missing official Full download on homepage');
  assert.ok(!html.includes('MMO Realms'), 'Do not promote unrelated server brands on the official homepage');
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1, 'Only one home identity JSON-LD script should be generated: ' + file);
  const graph = JSON.parse(scripts[0][1]);
  assert.equal(graph['@context'], 'https://schema.org');
  assert.ok(Array.isArray(graph['@graph']), 'JSON-LD must provide an identity graph');
  const entity = type => graph['@graph'].find(item => item['@type'] === type);
  const website = entity('WebSite');
  const publisher = entity('Person');
  const modpack = entity('CreativeWork');
  const page = entity('WebPage');
  assert.equal(website.name, 'Cobblemon Realms Wiki');
  assert.equal(website.url, origin + '/');
  assert.equal(publisher.name, 'LevelsFR');
  assert.equal(website.publisher['@id'], publisher['@id']);
  assert.equal(modpack.name, 'Cobblemon Realms');
  assert.equal(modpack.creator['@id'], publisher['@id']);
  assert.equal(modpack.url, 'https://www.curseforge.com/minecraft/modpacks/cobblemon-realms');
  assert.ok(publisher.sameAs.includes('https://github.com/LevelsFR'));
  assert.ok(publisher.sameAs.includes('https://modrinth.com/user/LevelsFR'));
  assert.equal(page.inLanguage, lang);
  assert.equal(page.name, expectedTitle);
  assert.equal(page.about['@id'], modpack['@id']);
}
assert.ok(!read('quests.html').includes('application/ld+json'), 'Home identity JSON-LD should not be duplicated across every page');

const missing = read('404.html');
assert.ok(missing.includes('<meta name="robots" content="noindex,follow">'), '404 must not be indexed');
assert.ok(!missing.includes('hreflang='), '404 must not be in language clusters');
const englishAprijuiceTitle = read('cobblemon-craft/aprijuice-guide.html').match(/<title>(.*?)<\/title>/i)?.[1];
const frenchAprijuiceTitle = read('fr-FR/cobblemon-craft/aprijuice-guide.html').match(/<title>(.*?)<\/title>/i)?.[1];
assert.ok(englishAprijuiceTitle && frenchAprijuiceTitle, 'Both Aprijuice language pages must have a title');
assert.notEqual(englishAprijuiceTitle, frenchAprijuiceTitle, 'Aprijuice title must be localized');
assert.ok(read('fr-FR/privacy-policy.html').includes('href="/fr-FR/legal-notice#contact"'), 'Root-relative French legal links must stay rooted at the site');
assert.ok(!read('fr-FR/privacy-policy.html').includes('href="/fr-FR/fr-FR/'), 'French routes must not repeat the locale prefix');
assert.ok(read('ourstorybot/terms-of-service.html').includes('href="/ourstorybot/privacy-policy"'), 'Root-relative bot policy links must stay rooted at the site');

const sitemap = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
for (const url of ['/', '/fr-FR/', '/quests', '/fr-FR/quests']) {
  assert.ok(sitemap.includes(`<loc>${origin}${url}</loc>`), `Missing sitemap URL: ${url}`);
}
assert.ok(!sitemap.includes('<loc>https://wiki.cobblemon-realms.com/404'), '404 must not be in sitemap');
const robots = fs.readFileSync(path.join(dist, 'robots.txt'), 'utf8');
assert.ok(robots.includes(`Sitemap: ${origin}/sitemap.xml`), 'Robots sitemap must point to official domain');
assert.ok(robots.includes('User-agent: *') && robots.includes('Allow: /'), 'Public crawlers must be able to read noindex directives');

const nonIndexableFiles = [
  'mods-guides/legendary_monuments/distortion_world.html',
  'mods-guides/legendary_monuments/distortion_world_portal.html',
  'fr-FR/mods-guides/legendary_monuments/distortion_world.html',
  'fr-FR/mods-guides/legendary_monuments/distortion_world_portal.html'
];
for (const file of nonIndexableFiles) {
  const html = read(file);
  assert.ok(html.includes('<meta name="robots" content="noindex,follow">'), `Expected noindex on ${file}`);
  assert.ok(!html.includes('hreflang='), `Noindex pages must not join language clusters: ${file}`);
  assert.ok(!sitemap.includes(`<loc>${origin}/${file.replace(/\.html$/i, '')}</loc>`), `Noindex page must be excluded from sitemap: ${file}`);
}

function walkHtml(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? walkHtml(file) : file.endsWith('.html') ? [file] : [];
  });
}

function canonicalForFile(relative) {
  const normalized = relative.split(path.sep).join('/');
  if (normalized === 'index.html') return '/';
  if (normalized.endsWith('/index.html')) return `/${normalized.slice(0, -'index.html'.length)}`;
  return `/${normalized.replace(/\.html$/i, '')}`;
}

function normalizeText(value) {
  return value
    .replace(/&amp;/g, '&').replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

const allHtmlFiles = walkHtml(dist).map((file) => path.relative(dist, file).split(path.sep).join('/'));
// Cloudflare redirects .html and /index.html URLs. Navigation and search should
// link directly to the same canonical URLs used in the sitemap.
const generatedRoutes = new Set(allHtmlFiles.filter((file) => file !== '404.html').map(canonicalForFile));
const generatedSearchEntries = JSON.parse(fs.readFileSync(path.join(dist, 'search-index.json'), 'utf8'));
for (const entry of generatedSearchEntries) {
  assert.ok(generatedRoutes.has(entry.href), `Search result is not a canonical page: ${entry.href}`);
}
for (const file of allHtmlFiles.filter((entry) => entry !== '404.html')) {
  const html = read(file);
  const sidebar = html.match(/<nav id="sidebar"[\s\S]*?<\/nav>/i)?.[0] || '';
  assert.ok(sidebar, `Missing sidebar: ${file}`);
  const links = [...sidebar.matchAll(/<a href="([^"]+)"/g)].map((match) => match[1]);
  for (const href of links) {
    assert.ok(generatedRoutes.has(href), `Sidebar links to a noncanonical page in ${file}: ${href}`);
  }
  const current = canonicalForFile(file);
  if (links.includes(current)) {
    assert.ok(sidebar.includes(`<a href="${current}" class="active" aria-current="page">`), `Missing active navigation: ${file}`);
  }
  const languageLink = html.match(/<a class="language" href="([^"]+)"/i)?.[1];
  if (languageLink) assert.ok(generatedRoutes.has(languageLink), `Language switch links to a noncanonical page in ${file}: ${languageLink}`);
}
const expectedNoindexFiles = new Set(['404.html', ...nonIndexableFiles]);
for (const file of allHtmlFiles) {
  const hasNoindex = /<meta name="robots" content="noindex,follow">/.test(read(file));
  assert.equal(hasNoindex, expectedNoindexFiles.has(file.split(path.sep).join('/')), `Unexpected noindex status: ${file}`);
}
for (const file of nonIndexableFiles.filter((value) => value.includes('distortion_world'))) {
  assert.equal((read(file).match(/<h1\b/gi) || []).length, 1, `Placeholder page must have one descriptive H1: ${file}`);
}
const indexablePages = allHtmlFiles
  .filter((file) => file !== '404.html')
  .map((file) => ({ file, html: read(file) }))
  .filter(({ html }) => !/<meta name="robots" content="noindex,follow">/.test(html));
verifyCanonicalArticleLinks(indexablePages.map(({ file }) => file), read, canonicalForFile, origin);
const headingCleanupPages = new Set([
  'fr-FR/mods-guides/worlds_and_dimensions/aether.html',
  'fr-FR/mods-guides/worlds_and_dimensions/deeper_and_darker.html',
  'fr-FR/mods-guides/luggage.html',
  'fr-FR/pokemons-exclusives/rotom-forms.html',
  'fr-FR/pokemons-exclusives/types_guides/type-cristal.html',
  'fr-FR/pokemons-exclusives/types_guides/type-shadow.html',
  'fr-FR/settings/cavesonly.html',
  'mods-guides/chunky.html',
  'mods-guides/CobbleSafari/sinnoh_underground.html',
  'mods-guides/CobbleSafari/traders_trade_list.html',
  'mods-guides/luggage.html',
  'mods-guides/worlds_and_dimensions/aether.html',
  'mods-guides/worlds_and_dimensions/deeper_and_darker.html',
  'pokemons-exclusives/extra-eevee.html',
  'pokemons-exclusives/rotom-forms.html',
  'pokemons-exclusives/types_guides/type-shadow.html',
  'settings/cavesonly.html',
  'settings/optimize-solo-performance.html'
]);
const legacyHeadingSkip = (file) =>
  /^(?:fr-FR\/)?pokemons-guides\/gen-list2?\/gen_[1-9]\.html$/.test(file)
  || ['fr-FR/mods-guides/CobbleSafari/wild_pokemon_safari.html', 'mods-guides/musicinterface.html'].includes(file);
let retainedLegacyHeadingSkips = 0;
for (const { file, html } of indexablePages) {
  const article = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1] || '';
  assert.ok(article, `Missing article body: ${file}`);
  const headings = [...article.matchAll(/<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/gi)]
    .map(([, level, attrs, content]) => ({
      level: Number(level),
      id: attrs.match(/\bid="([^"]*)"/)?.[1] || '',
      text: content.replace(/<[^>]+>/g, ' ').replace(/&[^;]+;/g, ' ').replace(/\s+/g, ' ').trim()
    }));
  const primaryHeadings = headings.filter((heading) => heading.level === 1);
  assert.equal(primaryHeadings.length, 1, `Expected one primary H1 in ${file}; found ${primaryHeadings.length}`);
  assert.ok(primaryHeadings[0].text, `Primary H1 must be meaningful in ${file}`);
  const ids = headings.map(({ id }) => id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, `Heading IDs must be unique in ${file}`);
  let previousLevel = 0;
  const skips = [];
  for (const heading of headings) {
    if (previousLevel && heading.level > previousLevel + 1) {
      skips.push(`H${previousLevel} -> H${heading.level} at "${heading.text}"`);
    }
    previousLevel = heading.level;
  }
  if (skips.length) {
    assert.ok(legacyHeadingSkip(file), `Invalid heading hierarchy in ${file}: ${skips.join('; ')}`);
    retainedLegacyHeadingSkips += 1;
  }
  if (headingCleanupPages.has(file)) {
    assert.equal(skips.length, 0, `Heading hierarchy must not skip levels in ${file}: ${skips.join('; ')}`);
    assert.ok(headings.filter(({ level }) => level === 2 || level === 3).every(({ text }) => text), `TOC headings need text in ${file}`);
  }
}
const extraEeveelutions = read('pokemons-exclusives/extra-eevee.html').match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1] || '';
const extraEeveelutionsH2 = [...extraEeveelutions.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)]
  .map(([, heading]) => heading.replace(/<[^>]+>/g, ' ').replace(/&[^;]+;/g, ' ').replace(/\s+/g, ' ').trim())
  .filter((heading) => !/contact\s+us/i.test(heading));
assert.equal(extraEeveelutionsH2.length, 11, 'Extra Eeveelutions forms must be H2 ToC groups');
const eeveeTocCode = fs.readFileSync(path.join(root, 'assets/page-toc-collapse.js'), 'utf8');
assert.ok(eeveeTocCode.includes("article.querySelectorAll('h2')") && eeveeTocCode.includes("cursor.matches?.('h3')"), 'Extra Eeveelutions collapsible ToC must group H3 sections beneath H2 forms');
const tocScript = fs.readFileSync(path.join(root, 'assets/wiki-enhancements.js'), 'utf8');
assert.ok(tocScript.includes("article.querySelectorAll('h2, h3')") && tocScript.includes('heading.id = id'), 'Desktop ToC must assign section anchors to H2/H3 headings');
const missingAltImages = allHtmlFiles.flatMap((file) => [...read(file).matchAll(/<img\b[^>]*>/gi)]
  .filter(([tag]) => !/\balt\s*=/i.test(tag))
  .map(([tag]) => `${file}: ${tag.slice(0, 120)}`));
assert.equal(missingAltImages.length, 0, `Every generated image must have an alt attribute: ${missingAltImages.slice(0, 10).join('; ')}`);
const imageTags = allHtmlFiles.flatMap((file) => {
  const article = read(file).match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1] || '';
  return [...article.matchAll(/<img\b[^>]*>/gi)].map(([tag]) => ({ file, tag }));
});
const emptyAltCount = imageTags.filter(({ tag }) => /\balt\s*=\s*(?:""|'')/i.test(tag)).length;
const imagesWithSource = (pattern) => imageTags.filter(({ tag }) => pattern.test(tag.match(/\bsrc\s*=\s*(["'])(.*?)\1/i)?.[2] || ''));
const typeImages = imagesWithSource(/\/imgwiki\/Types\/type_[a-z_]+\.png(?:\?|&|"|'|$)/i);
const unresolvedTypeAlternatives = typeImages.filter(({ file, tag }) =>
  !file.endsWith('mods-guides/CobbleSafari/wild_pokemon_safari.html') && /\balt\s*=\s*(?:""|'')/i.test(tag));
assert.equal(unresolvedTypeAlternatives.length, 0, `Meaningful Pokémon type icons need localized alternatives: ${unresolvedTypeAlternatives.slice(0, 5).map(({ file }) => file).join(', ')}`);
const aprijuiceImages = imagesWithSource(/\/imgwiki\/Craft-recettes\/craft_aprijuice\/plain_aprijuice\/plain_(?:red|blue|pink|yellow|green|white|black)_aprijuice\.png(?:\?|&|"|'|$)/i);
assert.equal(aprijuiceImages.filter(({ tag }) => /\balt\s*=\s*(?:""|'')/i.test(tag)).length, 0, 'Aprijuice illustrations need color alternatives');
const lostLoreImages = imagesWithSource(/\/imgwiki\/Lost-Lore\/char2_bulb_squi2\/char2_bulb2_squir2\.png(?:\?|&|"|'|$)/i);
assert.equal(lostLoreImages.filter(({ tag }) => /\balt\s*=\s*(?:""|'')/i.test(tag)).length, 0, 'The Lost Lore trio image needs an alternative');
const improvedTypeCount = typeImages.length - typeImages.filter(({ file, tag }) => file.endsWith('mods-guides/CobbleSafari/wild_pokemon_safari.html') || /\balt\s*=\s*(?:""|'')/i.test(tag)).length;
assert.equal(improvedTypeCount, 818, `Expected localized alternatives for 818 meaningful type icons, found ${improvedTypeCount}`);
assert.equal(aprijuiceImages.length, 14, `Expected 14 localized Aprijuice alternatives, found ${aprijuiceImages.length}`);
assert.equal(lostLoreImages.length, 6, `Expected six Lost Lore alternatives, found ${lostLoreImages.length}`);
assert.equal(emptyAltCount, 1614, `Retain empty alternatives only for decorative or adjacent-label images; expected 1614, found ${emptyAltCount}`);
const seenTitles = new Map();
const seenDescriptions = new Map();
for (const { file, html } of indexablePages) {
  const canonical = canonicalForFile(file);
  assert.equal((html.match(/<link rel="canonical"/g) || []).length, 1, `Expected one canonical on ${file}`);
  assert.ok(html.includes(`<link rel="canonical" href="${origin}${canonical}">`), `Canonical must match route: ${file}`);
  const title = html.match(/<title>([^<]+)<\/title>/i)?.[1] || '';
  const description = html.match(/<meta name="description" content="([^"]+)">/i)?.[1] || '';
  assert.ok(title, `Missing title on ${file}`);
  assert.ok(description.length >= 50 && description.length <= 250, `Unhelpful description on ${file}`);
  const language = file.startsWith('fr-FR/') ? 'fr' : 'en';
  const titleKey = `${language}:${normalizeText(title)}`;
  assert.ok(!seenTitles.has(titleKey), `Duplicate title in ${language}: ${seenTitles.get(titleKey)} and ${file}`);
  seenTitles.set(titleKey, file);
  const descriptionKey = normalizeText(description);
  assert.ok(!seenDescriptions.has(descriptionKey), `Duplicate description: ${seenDescriptions.get(descriptionKey)} and ${file}`);
  seenDescriptions.set(descriptionKey, file);
}

const sitemapUrls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, value]) => value);
const sitemapSet = new Set(sitemapUrls);
assert.equal(sitemapSet.size, sitemapUrls.length, 'Sitemap URLs must be unique');
assert.deepEqual(
  [...sitemapSet].sort(),
  indexablePages.map(({ file }) => `${origin}${canonicalForFile(file)}`).sort(),
  'Sitemap must contain every indexable page exactly once and no noindex page'
);

const pagesByUrl = new Map(indexablePages.map(({ file, html }) => [`${origin}${canonicalForFile(file)}`, { file, html }]));
for (const file of [
  'pokemons-exclusives/ash-greninja.html', 'pokemons-exclusives/illusionary_rayquaza.html',
  'mods-guides/rustling_spots.html', 'mods-guides/CobbleSafari/safari_dimension.html',
  'pokemons-exclusives/crystal-onix.html', 'pokemons-exclusives/primal_dialga.html',
  'installation.html', 'pokemons-exclusives/mt_mt2.html', 'pokemons-exclusives/virus-groudon.html'
]) {
  const english = read(file).match(/<title>([^<]+)<\/title>/i)?.[1];
  const french = read('fr-FR/' + file).match(/<title>([^<]+)<\/title>/i)?.[1];
  assert.ok(english && french && english !== french, `Translated pages need distinct localized titles: ${file}`);
}
assert.match(read('fr-FR/pokemons-exclusives/ash-greninja.html'), /<title>Amphinobi de Sacha : formes et talent/);
for (const { file, html } of indexablePages) {
  const alternates = [...html.matchAll(/<link rel="alternate" hreflang="(en|fr|x-default)" href="([^"]+)">/g)]
    .map(([, language, href]) => [language, href]);
  if (!alternates.length) continue;
  const links = new Map(alternates);
  assert.equal(links.size, 3, `Language alternates must be unique and reciprocal: ${file}`);
  assert.equal(alternates.length, 3, `Language cluster must contain EN, FR, and x-default: ${file}`);
  assert.equal(links.get('x-default'), links.get('en'), `x-default must point to English: ${file}`);
  const expectedLanguage = file.startsWith('fr-FR/') ? 'fr' : 'en';
  const selfUrl = `${origin}${canonicalForFile(file)}`;
  assert.equal(links.get(expectedLanguage), selfUrl, `Page must identify itself in its language cluster: ${file}`);
  const english = pagesByUrl.get(links.get('en'));
  const french = pagesByUrl.get(links.get('fr'));
  assert.ok(english && french, `Language alternates must point to indexable pages: ${file}`);
  for (const peer of [english, french]) {
    const peerLinks = new Map([...peer.html.matchAll(/<link rel="alternate" hreflang="(en|fr|x-default)" href="([^"]+)">/g)]
      .map(([, language, href]) => [language, href]));
    assert.deepEqual(peerLinks, links, `Language alternates must be reciprocal: ${file} and ${peer.file}`);
  }
}

const searchIndex = JSON.parse(fs.readFileSync(path.join(dist, 'search-index.json'), 'utf8'));
const pageUpdates = JSON.parse(fs.readFileSync(path.join(dist, 'page-updates.json'), 'utf8'));
for (const file of nonIndexableFiles) {
  const route = `/${file.replace(/\.html$/i, '')}`;
  assert.ok(!searchIndex.some((entry) => entry.href === route), `Noindex page must be excluded from search: ${file}`);
  assert.ok(!pageUpdates.some((entry) => entry.path === route), `Noindex page must be excluded from recent updates: ${file}`);
}
const audit = JSON.parse(fs.readFileSync(path.join(dist, 'wiki-audit.json'), 'utf8'));
assert.equal(audit.links.broken.length, 0, 'Generated audit must report no broken internal links');
assert.equal(audit.duplicateTitles.length, 0, 'Generated audit must report no duplicate titles');
assert.equal(audit.links.orphanPages.length, 0, 'Generated audit must include site navigation when finding orphan pages');
assert.equal(audit.content.warnings.filter((item) => item.type === 'missing-description').length, 0, 'Generated metadata must be reflected in the audit report');
console.log(`Wiki SEO checks passed: canonicals, metadata, sitemap, hreflang, links, indexability; ${indexablePages.length} indexable pages have one H1; ${retainedLegacyHeadingSkips} known unrelated heading skips remain; 838 image alternatives improved and ${emptyAltCount} intentionally empty alternatives retained.`);
