import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { marked } from 'marked';
import { isNonIndexableMarkdown } from './seo-policy.mjs';
import { localizeRepositoryImages, prepareArticleImages } from './article-images.mjs';
import { addSectionAnchors } from './article-headings.mjs';
import { canonicalHtmlPath, normalizeMarkdownHref } from './canonical-article-links.mjs';

const root = process.cwd();
const out = path.join(root, 'dist');
const ignored = new Set(['.git', '.gitignore', 'node_modules', 'dist', '.github', '.wrangler', '.wrangler-dry-run', '.xdg-config', 'scripts',
  'wrangler.json', 'wrangler.jsonc', 'wrangler.toml', 'package.json', 'package-lock.json', '.npmrc', '.dev.vars', '.env']);
// Public GitHub documentation that must never become a website route or search entry.
const repositoryOnlyMarkdown = new Set(['CHANGELOG.md', 'CHANGELOG_FR.md']);
// Old GitBook source assets are not part of the published wiki pages.
function isLegacyAssetMarkdown(relative) {
  return relative.startsWith('fr-FR/.gitbook/assets/') && relative.endsWith('.md');
}
const buildVersion = Date.now().toString(36);
const packRelease = JSON.parse(fs.readFileSync(path.join(root, 'assets/pack-release.json'), 'utf8'));
const packVersion = String(packRelease.full.version).replace(/[^0-9.a-z-]/gi, '');
let interactiveBlockCounter = 0;

const emojiShortcodes = new Map([
  ['inbox_tray', '📥'],
  ['mag_right', '🔎'],
  ['package', '📦'],
  ['hourglass_flowing_sand', '⏳'],
  ['rocket', '🚀'],
  ['apple', '🍎'],
  ['coffee', '☕'],
  ['warning', '⚠️'],
  ['gift', '🎁'],
  ['desktop_computer', '🖥️'],
  ['computer', '💻'],
  ['floppy_disk', '💾'],
  ['globe_with_meridians', '🌐'],
  ['hammer_and_wrench', '🛠️'],
  ['file_folder', '📁'],
  ['open_file_folder', '📂'],
  ['page_facing_up', '📄'],
  ['wastebasket', '🗑️'],
  ['stop_sign', '🛑']
]);

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (ignored.has(entry.name) || /^\.(?:env|dev\.vars)\./i.test(entry.name) || /\.(?:pem|key|p12|pfx)$/i.test(entry.name)) return [];
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
  }[char]));
}

function stripMarkdown(value = '') {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/\{%[^%]+%\}/g, ' ')
    .replace(/[`*_>#\[\](){}|~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function replaceEmojiShortcodes(value = '') {
  return value.replace(/:([a-z0-9_+-]+):/gi, (match, name) => emojiShortcodes.get(name.toLowerCase()) || match);
}

marked.use({
  gfm: true,
  renderer: {
    link({ href, title, tokens }) {
      const text = this.parser.parseInline(tokens);
      const current = this.options.sourceDir || '';
      const normalized = normalizeMarkdownHref(href, current);
      return `<a href="${escapeHtml(normalized)}"${title ? ` title="${escapeHtml(title)}"` : ''}>${text}</a>`;
    }
  }
});

function renderGitBookMarkdown(source, sourceDir) {
  const blocks = [];
  // Prefer bundled images over a separate GitHub request for every illustration.
  let text = localizeRepositoryImages(source, root);
  text = text.replace(
    /https:\/\/raw\.githubusercontent\.com\/LevelsCraft7\/cobblemon-realms-wiki\/(?:refs\/heads\/main|main)\//g,
    'https://raw.githubusercontent.com/LevelsFR/cobblemon-realms-wiki/refs/heads/main/'
  );

  // Raw HTML links bypass marked's Markdown link renderer, so convert local .md routes too.
  text = text.replace(/(<a\b[^>]*\bhref=["'])([^"']+\.md(?:[?#][^"']*)?)(["'])/gi,
    (_, prefix, href, quote) => `${prefix}${normalizeMarkdownHref(href, sourceDir)}${quote}`);

  const storeBlock = (html) => {
    const token = `@@GITBOOK_BLOCK_${blocks.length}@@`;
    blocks.push(html);
    return `\n${token}\n`;
  };

  text = text.replace(/\{%\s*hint\s+style="([^"]+)"\s*%\}([\s\S]*?)\{%\s*endhint\s*%\}/g, (_, style, inner) => {
    const innerHtml = renderGitBookMarkdown(inner.trim(), sourceDir)
      .replace(/^\s*<p>\s*<\/p>\s*/i, '')
      .replace(/\s*<p>\s*<\/p>\s*$/i, '');
    return storeBlock(`<div class="hint hint-${escapeHtml(style)}">${innerHtml}</div>`);
  });

  text = text.replace(/\{%\s*tabs\s*%\}([\s\S]*?)\{%\s*endtabs\s*%\}/g, (_, inner) => {
    const tabs = [];
    const tabPattern = /\{%\s*tab\s+title="([^"]+)"\s*%\}([\s\S]*?)\{%\s*endtab\s*%\}/g;
    let match;
    while ((match = tabPattern.exec(inner)) !== null) {
      tabs.push({ title: match[1].trim(), content: match[2].trim() });
    }

    if (!tabs.length) return inner;

    const groupId = `gitbook-tabs-${interactiveBlockCounter++}`;
    const buttons = tabs.map((tab, index) => {
      const selected = index === 0;
      return `<button type="button" class="gitbook-tab${selected ? ' is-active' : ''}" role="tab" id="${groupId}-tab-${index}" aria-controls="${groupId}-panel-${index}" aria-selected="${selected}" tabindex="${selected ? '0' : '-1'}">${escapeHtml(tab.title)}</button>`;
    }).join('');

    const panels = tabs.map((tab, index) => {
      const selected = index === 0;
      const content = renderGitBookMarkdown(tab.content, sourceDir);
      return `<section class="gitbook-tab-panel${selected ? ' is-active' : ''}" role="tabpanel" id="${groupId}-panel-${index}" aria-labelledby="${groupId}-tab-${index}"${selected ? '' : ' hidden'}>${content}</section>`;
    }).join('');

    return storeBlock(`<div class="gitbook-tabs" data-gitbook-tabs><div class="gitbook-tab-list" role="tablist">${buttons}</div><div class="gitbook-tab-panels">${panels}</div></div>`);
  });

  text = text.replace(/\{%\s*stepper\s*%\}([\s\S]*?)\{%\s*endstepper\s*%\}/g, (_, inner) => {
    const steps = [];
    const stepPattern = /\{%\s*step\s*%\}([\s\S]*?)\{%\s*endstep\s*%\}/g;
    let match;
    while ((match = stepPattern.exec(inner)) !== null) {
      steps.push(match[1].trim());
    }

    if (!steps.length) return inner;

    const items = steps.map((step, index) => {
      const content = renderGitBookMarkdown(step, sourceDir);
      return `<div class="gitbook-step"><span class="gitbook-step-number" aria-hidden="true">${index + 1}</span><div class="gitbook-step-content">${content}</div></div>`;
    }).join('');

    return storeBlock(`<div class="gitbook-stepper">${items}</div>`);
  });

  text = text.replace(/\{%\s*[^%]+\s*%\}/g, '');
  text = replaceEmojiShortcodes(text);

  marked.setOptions({ sourceDir });
  let html = marked.parse(text);
  blocks.forEach((block, index) => {
    const token = `@@GITBOOK_BLOCK_${index}@@`;
    html = html.replace(new RegExp(`<p>\\s*${token}\\s*<\\/p>`), block);
    html = html.replace(token, block);
  });
  return html;
}

function pageHref(relative) {
  return canonicalHtmlPath(relative.replace(/README\.md$/i, 'index.html').replace(/\.md$/i, '.html'));
}

function parseSummary(summaryPath, prefix = '') {
  if (!fs.existsSync(summaryPath)) return [];
  const lines = fs.readFileSync(summaryPath, 'utf8').split(/\r?\n/);
  const groups = [];
  let current = { title: 'Pages', items: [] };

  for (const line of lines) {
    const section = line.match(/^##\s+(.+)/);
    if (section) {
      if (current.items.length) groups.push(current);
      current = { title: section[1], items: [] };
      continue;
    }
    const link = line.match(/^(\s*)\*\s+\[([^\]]+)\]\(([^)]+)\)/);
    if (!link) continue;
    const depth = Math.floor(link[1].length / 2);
    const raw = path.posix.join(prefix, link[3]);
    current.items.push({ depth, href: pageHref(raw), label: link[2] });
  }
  if (current.items.length) groups.push(current);
  return groups;
}

function renderNav(groups, currentPath) {
  return groups.map((group, index) => {
    const active = group.items.some((item) => item.href === currentPath);
    const open = active || index < 3;
    const items = group.items.map((item) => {
      const activeClass = item.href === currentPath ? ' class="active" aria-current="page"' : '';
      return `<li style="--depth:${item.depth}"><a href="${item.href}"${activeClass}>${escapeHtml(item.label)}</a></li>`;
    }).join('\n');
    return `<details class="nav-group"${open ? ' open' : ''}>
      <summary><span>${escapeHtml(group.title)}</span><span class="nav-chevron" aria-hidden="true"></span></summary>
      <ul>${items}</ul>
    </details>`;
  }).join('\n');
}

function renderCredits(language) {
  const french = language === 'fr';
  return `<footer class="sidebar-credits" aria-label="${french ? 'Crédits du wiki' : 'Wiki credits'}">
    <div class="sidebar-credits-title">
      <span class="sidebar-credits-mark" aria-hidden="true">C</span>
      <span>${french ? 'Crédits du wiki' : 'Wiki Credits'}</span>
    </div>
    <div class="sidebar-credit-person">
      <a class="sidebar-credit-link" href="https://www.curseforge.com/members/levelsfr/projects" target="_blank" rel="noopener noreferrer">
        <strong>LevelsFR</strong>
      </a>
      <small>${french ? 'Créateur de Cobblemon Realms' : 'Creator of Cobblemon Realms'}</small>
    </div>
    <div class="sidebar-credit-person">
      <strong>FabLeKebab</strong>
      <small>${french ? 'Administrateur et rédacteur du wiki' : 'Wiki Administrator & Writer'}</small>
    </div>
  </footer>`;
}

function renderLegalFooter(language) {
  const french = language === 'fr';
  const prefix = french ? '/fr-FR' : '';
  const links = french
    ? [['Mentions légales', 'legal-notice'], ['Confidentialité', 'privacy-policy'], ['Cookies', 'cookies'], ["Conditions d'utilisation", 'terms-of-use']]
    : [['Legal Notice', 'legal-notice'], ['Privacy Policy', 'privacy-policy'], ['Cookies', 'cookies'], ['Terms of Use', 'terms-of-use']];
  const nav = links.map(([label, route]) =>
    `<a href="${prefix}/${route}">${escapeHtml(label)}</a>`
  ).join('');
  return `<footer class="site-legal-footer" aria-label="${french ? 'Informations légales' : 'Legal information'}">
    <div class="site-legal-inner">
      <div class="site-legal-top">
        <div class="site-legal-brand"><strong>Cobblemon Realms Wiki</strong><span>© ${new Date().getFullYear()} Our Story Collection</span></div>
        <nav class="site-legal-links" aria-label="${french ? 'Liens juridiques' : 'Legal links'}">${nav}</nav>
      </div>
      <div class="site-legal-bottom">
        <p class="site-legal-disclaimer">${french
          ? "Projet indépendant. Ceci n'est pas un produit officiel Minecraft ou Pokémon. Non approuvé ni affilié à Mojang Studios, Microsoft, Nintendo, The Pokémon Company ou GAME FREAK."
          : 'Independent community project. NOT AN OFFICIAL MINECRAFT OR POKÉMON PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG, MICROSOFT, NINTENDO, THE POKÉMON COMPANY OR GAME FREAK.'}</p>
        <div class="site-legal-controls">
          <button class="site-legal-analytics" type="button" data-analytics-toggle aria-pressed="false">
            ${french ? 'Désactiver les statistiques facultatives' : 'Disable optional analytics'}
          </button>
          <details class="site-legal-contact" data-contact-reveal>
            <summary>${french ? 'Afficher l’e-mail de contact' : 'Reveal contact email'}</summary>
            <span data-wiki-contact-email></span>
          </details>
          <a href="https://discord.gg/kb8NSTF45n" target="_blank" rel="noopener noreferrer">${french ? 'Discord communautaire' : 'Community Discord'}</a>
        </div>
      </div>
    </div>
  </footer>`;
}

function getLastUpdated(file) {
  const relative = path.relative(root, file).split(path.sep).join('/');
  try {
    const value = execFileSync(
      'git',
      ['log', '-1', '--format=%cI', '--', relative],
      { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    ).trim();
    if (value) {
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) return date;
    }
  } catch {
    // A deployment may not expose the complete Git history.
  }
  return fs.statSync(file).mtime;
}

function formatUpdatedDate(date, language) {
  return new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
}

const markdownFiles = walk(root).filter((file) => {
  const relative = path.relative(root, file).split(path.sep).join('/');
  return relative.endsWith('.md') && relative !== 'SUMMARY.md' && relative !== 'fr-FR/SUMMARY.md' && !repositoryOnlyMarkdown.has(relative) && !isLegacyAssetMarkdown(relative);
});

const markdownOutputPaths = new Set(markdownFiles
  .filter((file) => !isNonIndexableMarkdown(path.relative(root, file).split(path.sep).join('/')))
  .map((file) => {
    const relative = path.relative(root, file).split(path.sep).join('/');
    return relative.replace(/README\.md$/i, 'index.html').replace(/\.md$/i, '.html');
  }));

const searchIndex = markdownFiles.filter((file) => !isNonIndexableMarkdown(path.relative(root, file).split(path.sep).join('/'))).map((file) => {
  const relative = path.relative(root, file).split(path.sep).join('/');
  const raw = fs.readFileSync(file, 'utf8');
  const title = raw.match(/^#\s+(.+)$/m)?.[1]?.replace(/\*\*/g, '') || path.basename(relative, '.md');
  return {
    title: stripMarkdown(title),
    href: pageHref(relative),
    // Keep the entire documentation text searchable, including species near the end of long guides.
    text: stripMarkdown(raw),
    language: relative.startsWith('fr-FR/') ? 'fr' : 'en'
  };
});

const navGroupsEn = parseSummary(path.join(root, 'SUMMARY.md'));
const navGroupsFr = parseSummary(path.join(root, 'fr-FR', 'SUMMARY.md'), 'fr-FR');

function pageTemplate({ title, body, nav, language, alternate, updatedIso, updatedLabel, pagePath }) {
  const french = language === 'fr';
  const themeLabel = french ? 'Activer le mode jour' : 'Enable light mode';
  const documentTitle = pagePath === 'index.html'
    ? 'Cobblemon Realms | Official Modpack Wiki by LevelsFR'
    : pagePath === 'fr-FR/index.html'
      ? 'Cobblemon Realms | Wiki officiel du modpack par LevelsFR'
      : `${title} | Cobblemon Realms Wiki`;
  return `<!doctype html>
<html lang="${language}" data-theme="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="theme-color" content="#191919">
  <title>${escapeHtml(documentTitle)}</title>
  <script>(()=>{try{const t=localStorage.getItem('cobblemon-wiki-theme');document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch{document.documentElement.dataset.theme='dark'}})();</script>
  <link rel="stylesheet" href="/assets/wiki.css?v=${buildVersion}">
  <link rel="stylesheet" href="/assets/wiki-enhancements.css?v=${buildVersion}">
  <link rel="stylesheet" href="/assets/legal-footer.css?v=${buildVersion}">
  <link rel="stylesheet" href="/assets/wiki-expedition.css?v=${buildVersion}">
  <script defer src="/assets/wiki.js?v=${buildVersion}"></script>
  <script defer src="/assets/wiki-enhancements.js?v=${buildVersion}"></script>
  <script defer src="/assets/privacy-controls.js?v=${buildVersion}"></script>
  <script defer src="/assets/contact-reveal.js?v=${buildVersion}"></script>
  ${/(^|\/)start-here\.html$/.test(pagePath) ? `<script defer src="/assets/start-guide.js?v=${buildVersion}"></script>` : ''}
  ${/(^|\/)spawn-explorer\.html$/.test(pagePath) ? `<script defer src="/assets/spawn-explorer.js?v=${buildVersion}"></script>` : ''}
</head>
<body>
  <div id="reading-progress" class="reading-progress" aria-hidden="true"><span></span></div>
  <header class="topbar">
    <button id="menu" class="menu-button" type="button" aria-label="${french ? 'Ouvrir le menu' : 'Open menu'}">☰</button>
    <a class="brand" href="/${french ? 'fr-FR/' : ''}" aria-label="Cobblemon Realms Wiki">
      <span class="brand-copy"><strong>Cobblemon Realms <span class="brand-version">v${escapeHtml(packVersion)}</span></strong><small>Wiki</small></span>
    </a>
    <div class="search-wrap">
      <span class="search-icon" aria-hidden="true"></span>
      <input id="search" type="search" autocomplete="off" spellcheck="false" placeholder="${french ? 'Rechercher dans le wiki…' : 'Search the wiki…'}" aria-label="${french ? 'Rechercher dans le wiki' : 'Search the wiki'}" aria-controls="search-results" aria-expanded="false">
      <kbd>Ctrl K</kbd>
      <div id="search-results" class="search-results" role="listbox" hidden></div>
    </div>
    ${alternate ? `<a class="language" href="${alternate.href}">${alternate.label}</a>` : ''}
    <button id="theme-toggle" class="theme-toggle" type="button" aria-label="${themeLabel}" aria-pressed="false" title="${themeLabel}">
      <span class="theme-icon theme-icon-sun" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42"></path></svg></span>
      <span class="theme-icon theme-icon-moon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z"></path></svg></span>
    </button>
  </header>
  <div class="layout">
    <nav id="sidebar" aria-label="${french ? 'Navigation du wiki' : 'Wiki navigation'}">
      <div class="sidebar-navigation">${nav}</div>
      ${renderCredits(language)}
    </nav>
    <main>
      <article>
        ${prepareArticleImages(body, root, pagePath)}
        <footer class="article-meta">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 8v4l2.5 1.5"></path><circle cx="12" cy="12" r="8.5"></circle></svg>
          <span>${french ? 'Dernière mise à jour' : 'Last updated'} <time datetime="${escapeHtml(updatedIso)}">${escapeHtml(updatedLabel)}</time></span>
        </footer>
      </article>
    </main>
    <aside id="page-toc" class="page-toc" aria-label="${french ? 'Sommaire de cette page' : 'On this page'}">
      <strong class="page-toc-title">${french ? 'Sur cette page' : 'On this page'}</strong>
      <nav></nav>
    </aside>
  </div>
  ${renderLegalFooter(language)}
  <button id="back-to-top" class="back-to-top" type="button" aria-label="${french ? 'Retour en haut' : 'Back to top'}" title="${french ? 'Retour en haut' : 'Back to top'}">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 14 6-6 6 6"></path></svg>
  </button>
</body>
</html>`;
}

for (const file of walk(root)) {
  const relative = path.relative(root, file).split(path.sep).join('/');
  if (relative === 'SUMMARY.md' || relative === 'fr-FR/SUMMARY.md' || repositoryOnlyMarkdown.has(relative) || isLegacyAssetMarkdown(relative)) continue;

  if (!relative.endsWith('.md')) {
    const destination = path.join(out, relative);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(file, destination);
    continue;
  }

  const sourceDir = path.posix.dirname(relative) === '.' ? '' : path.posix.dirname(relative);
  const raw = fs.readFileSync(file, 'utf8');
  let body = renderGitBookMarkdown(raw, sourceDir);
  if (relative.replace(/^fr-FR\//, '') === 'pokemons-exclusives/baby-legends.md') body = addSectionAnchors(body);
  const firstHeading = raw.match(/^#\s+(.+)$/m)?.[1]?.replace(/\*\*/g, '') || 'Cobblemon Realms Wiki';
  const isFrench = relative.startsWith('fr-FR/');
  const language = isFrench ? 'fr' : 'en';
  const outputRelative = relative.replace(/README\.md$/i, 'index.html').replace(/\.md$/i, '.html');
  const currentPath = pageHref(relative);
  const alternateRelative = isFrench ? outputRelative.replace(/^fr-FR\//, '') : `fr-FR/${outputRelative}`;
  const alternate = markdownOutputPaths.has(alternateRelative)
    ? { href: canonicalHtmlPath(alternateRelative), label: isFrench ? 'EN' : 'FR' }
    : null;
  const updatedDate = getLastUpdated(file);
  const html = pageTemplate({
    title: firstHeading,
    body,
    nav: renderNav(isFrench ? navGroupsFr : navGroupsEn, currentPath),
    language,
    alternate,
    pagePath: outputRelative,
    updatedIso: updatedDate.toISOString(),
    updatedLabel: formatUpdatedDate(updatedDate, language)
  });
  const destination = path.join(out, outputRelative);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, html);
}

fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
fs.writeFileSync(path.join(out, 'search-index.json'), JSON.stringify(searchIndex));
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('Wiki generated in dist/');
