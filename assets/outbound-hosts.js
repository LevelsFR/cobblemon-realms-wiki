(() => {
  const domains = Object.freeze({
    curseforge: ['curseforge.com'],
    discord: ['discord.com', 'discord.gg'],
    github: ['github.com'],
    bisecthosting: ['bisecthosting.com'],
    gitbook: ['gitbook.io'],
    modrinth: ['modrinth.com'],
    patreon: ['patreon.com']
  });
  const destinations = Object.freeze([
    'curseforge', 'discord', 'github', 'bisecthosting', 'gitbook',
    'modrinth', 'patreon', 'external'
  ]);

  function classifyHostname(value) {
    const hostname = String(value || '').trim().toLowerCase().replace(/\.$/, '');
    for (const [category, roots] of Object.entries(domains)) {
      if (roots.some(root => hostname === root || hostname.endsWith(`.${root}`))) return category;
    }
    return 'external';
  }

  Object.defineProperty(globalThis, 'CR_WIKI_OUTBOUND_POLICY', {
    value: Object.freeze({ destinations, classifyHostname }),
    configurable: false,
    writable: false
  });
})();
