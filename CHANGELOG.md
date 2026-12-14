# Cobblemon Realms Wiki Changelog

> **Repository-only maintenance history.** This document tracks changes to the **wiki**, not Cobblemon Realms modpack releases. It is public to anyone viewing this GitHub repository but is intentionally **excluded from the generated website, wiki search, navigation and sitemap**. For the modpack release history, use the [official wiki](https://wiki.cobblemon-realms.com/version-history).

## 14 December 2026

### Admin V8 personalization fix

- Fixed the personalization dialog initialization so both navigation-mode options are inserted correctly.
- Added an editorial regression test covering dialog opening, preference selection, saving and closing.

Source: [PR #62](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/62) ([7bc65653](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/7bc65653f53b9b44f514cf8303078011fced8457)). Merged; live deployment and browser verification remain to be confirmed.

### SEO Analytics, privacy and Admin V8 reporting

- Added 7-, 28- and 90-day reporting alongside the existing periods, language filters, period comparisons and page/destination breakdowns.
- Added separate Modrinth and Patreon outbound categories with strict hostname matching. Historical external events remain unclassified.
- Replaced free-text search telemetry with predefined topic categories; legacy search endpoints no longer store submitted text. Historical records remain intact pending a separate retention decision.
- Consolidated analytics privacy checks, bounded event payloads and made paired cumulative/hourly D1 writes atomic.
- Updated the bilingual privacy and cookie notices, analytics documentation and regression tests.
- Preserved the 326 canonical sitemap URLs and the existing SEO and access-control policies. Production-specific authenticated reporting and endpoint checks remain follow-up items.

Source: [3ba56c80](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/3ba56c803bd275c38e861aebdb89c87d09d18b79) ([PR #61](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/61)).

## 13 December 2026

### SEO Growth V4: Our Story project discovery

- Added a bilingual Our Story Collection section to the existing Mod Guides index, with official links for seven LevelsFR projects.
- Distinguished independently published releases from versions verified in the Realms 6.3 server packs; added official PokéBadges links to the trainer progression guides.
- Preserved existing navigation, page URLs and metadata. No unverified official server onboarding instructions were introduced.

Source: [cb300897](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/cb3008976f00321ba467ea0a1358923c885db0fc) ([PR #60](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/60)).

## 12 December 2026

### SEO Growth V3: verified gameplay documentation

- Refreshed nine English/French guide pairs using the shipped Realms 6.3 archives and mod sources: CobbleSafari, Hyperspace Donuts, Dream Catcher, Dream String, Baby Legends, CobbleWorkers, Cobbreeding, Johto legendary Pokémon and trainer progression.
- Corrected Delcalf evolution conditions, Cobbreeding egg settings, Safari and Dream item explanations, and distinctions between Ho-Oh summoning systems.
- Clarified trainer troubleshooting and the difference between shipped configuration and live server settings, which were not independently verified.

Source: [e762870e](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/e762870eebc477873285b91b09bba173ab0efe36) ([PR #57](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/57)).

### SEO Growth V2: canonical links and topic navigation

- Normalized internal article links to canonical destinations while preserving fragments, language routes and historical redirects.
- Improved contextual navigation between eight guide pairs, including beginner guidance, forms, spawns, Safari and legendary content.
- Added canonical-link regression tests and an internal-link graph audit. Preserved sitemap membership and intentionally excluded routes.

Source: [e71e0751](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/e71e0751d091c8b0bfa82aae43460b81dac78c5f) ([PR #55](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/55)).

### SEO Growth V1: search relevance

- Improved titles and descriptions where appropriate and clarified content for CobbleSafari, CobbleWorkers, Dream String, Black Tyranitar and trainer progression.
- Strengthened contextual links between Dream String and Dream Catcher and between Pokémon Forms and Baby Legends.
- Updated seven bilingual guide pairs without adding competing landing pages.

Source: [07c0627c](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/07c0627ceca052665882fa141cffde83a978d93e).

### SEO Foundation: accessibility and indexing reliability

- Corrected duplicate SEO metadata, image alternatives, multiple H1 headings and malformed internal links.
- Applied targeted indexing policies to internal editorial documentation and incomplete Distortion World guides while preserving existing canonical URLs and historical redirects.
- Updated the build, SEO regression checks and Wrangler dependency. These improvements do not guarantee search rankings.

Source: [61f49ce3](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/61f49ce36d830b47e145ec2647e95ebc8d7c8ffc).

## 6 December 2026

### Riding guide: Ride+ 1.4.2

- Updated both riding guides to document the visual rider-position calibrations of twelve existing mounts.
- Preserved movement styles, riding statistics and seat counts; these are not twelve new mounts.
- Updated the source-version references while retaining the distinction between standalone Ride+ and the version installed in a particular modpack release.

Sources: [6a5eabf2](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/6a5eabf2c5803c520a9e445d722c5492882a9a4d), [083d5c10](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/083d5c10cebb08873ab88263ef2e7df6d92112d7), [586db75f](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/586db75ff8fadaf6dc3a32b2b78a1201253f9c15).

## 4 December 2026

### Riding guide: Ride+ 1.4.1

- Expanded the bilingual catalogue to 281 Pokémon/form entries, including Celesteela as a one-seat flying mount and a separate entry for the already supported Galarian Rapidash.
- Documented the Fabric startup fix in the standalone Ride+ release.

Sources: [3258db56](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/3258db560acc568e806da233ff3e27203fc50028), [9b7eb2f3](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/9b7eb2f3ccdf2fcf4280c280ace2730b917df04c).

## 3 December 2026

### Riding guide: Ride+ 1.4.0

- Updated the bilingual riding catalogue from 264 to 279 Pokémon/form entries, including twelve species and three form extensions.
- Documented Mega Gengar, Mega Rayquaza and Galarian Moltres, with source-version and installed-version caveats.

Source: [04088080](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/04088080e73d6e63401e9f2c6180ee3ed059c72d).

## 23 November 2026

### Admin V8 editorial workspace and visual integration

- Introduced a player-focused editorial workspace with contextual guidance, customizable navigation, local account-specific preferences and direct GitHub source-edit links.
- Separated feedback into active, resolved and archived queues with status-appropriate actions.
- Aligned the administration and login interface with the public wiki branding and light/dark theme.
- Improved CSRF token synchronization and same-site submission handling while retaining signed-token checks and cross-site rejection.

Sources: [8eb881e9](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/8eb881e982b8ee60ab26b42751dbd2fbe20d79e4), [1a4fad82](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/1a4fad8236e42e48b9fd07feb8e39f0183feaf13), [af0b6a33](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/af0b6a33bf992f2594eb662716e8cfad821f68bb), [e7493e67](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/e7493e67e536d3960e595b9e29e63f23a0864793).

## 22 November 2026

### Admin V8 authentication, feedback and search

- Introduced GitHub OAuth for the admin interface, signed sessions, explicit owner/editor role checks and compatibility with existing protected workflows.
- Allowed authorized editors to authenticate independently of the legacy Basic Auth password and added safe authorization diagnostics.
- Restored feedback moderation with strict CSRF checks and support for privacy-browser submissions.
- Expanded search indexing to include full long articles, separated successful and zero-result search counts, and updated bilingual Baby Legends mechanics using the bundled v2.4 data.

Sources: [4e340631](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/4e3406310b4f9de50f377d0b2252ebf1035fb5e3), [bfa6b8cc](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/bfa6b8cc2629c02e9bea2b3db989bb30d4ec186c), [cd9983a6](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/cd9983a68f819ac92b3fb44145a911f545543285), [b98c98f7](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/b98c98f73a902bc5fdf374af3572e76167200388), [c6462a09](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/c6462a09e596d7bcdcaeefb692341ceb6013ed9a).

### Google Search Console 404 remediation

- Audited all **25 legacy URLs** shown in Search Console against the actual English and French wiki sources.
- Added **24 exact permanent (301) redirects** in the Cloudflare Static Assets `_redirects` file. This covers 18 duplicated generation-guide paths, renamed CobbleSafari guides, an outdated GitBook source asset, a legacy `.md` link, and old v6 changelog paths.
- Preserved **one legitimate 404** (`/i`) because no destination could be verified.
- Kept existing canonical URLs, sitemap, bilingual routes, D1 redirects and static-first Cloudflare routing unchanged.
- Added regression tests that verify every destination exists, has the expected canonical metadata, does not create a redirect chain, and does not appear as an obsolete URL in search or sitemap.
- Corrected an accidental `undefined` in the French version-history introduction, one of the canonical destinations.
- Production deployment and Google's eventual recrawl must be verified separately.

Source: [PR #45](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/45).

## 21 November 2026

### Official modpack identity and legacy GitBook cleanup

- Clarified the bilingual homepage identity: **Cobblemon Realms is the independent Minecraft Pokémon modpack created by LevelsFR** as part of Our Story Collection, not a generic server network.
- Added official Full and Lite CurseForge links, more specific homepage SEO titles and descriptions, and consistent social preview titles.
- Introduced homepage-only JSON-LD for the wiki (`WebSite`), public creator pseudonym (`Person`), modpack (`CreativeWork`) and localized home pages (`WebPage`), with verifiable official profile links.
- Completed previously pending GitBook cleanup: two legacy Markdown files are excluded from public page generation, search and sitemap. Language-switch links now appear only if their destination page exists.
- Expanded automated SEO and legacy-route regression tests. These changes do **not** guarantee Google rankings or corrections to AI Overviews.

Sources: [PR #39](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/39), [PR #44](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/44).

### Spawn Explorer powered by authoritative datapack JSON

- Replaced the initial changelog-based index with **149 actual natural-spawn JSON definitions** from **Cobblemon Biome Expanded Spawns v6.4.1**, pinned to an exact source revision.
- Added filters for Pokémon, rarity, biome and nighttime-only encounters; displayed raw biome IDs, level ranges, relative spawn weights, skylight constraints and links to each source definition.
- Excluded **24 optional-mod spawn files** from this standard-spawn explorer, notably Terralith compatibility data.
- Clearly distinguished the datapack's **v6.4.1** version from the last verified publicly released modpack version (**v6.3**).
- Extended automated source-data, build and SEO checks.

Source: [PR #42](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/42).

### New-player experience, guides and biome cleanup

- Published an interactive **Start Here** checklist in English and French. Checklist state is saved only in the visitor's browser.
- Added the first Spawn Explorer version and a bilingual guide index, replacing the obsolete Mod Guides placeholders.
- Removed outdated Terralith biome references from generation and Legendary Monuments guide tables in both languages.
- Preserved upstream native biome-tag reference entries where they document **optional compatibility**, with explanations that these do not represent installed biomes.
- Added a bilingual preparation guide for the **planned v6.4 removal of Create**, while preserving accurate documentation for **Full v6.3**, where Create remains included.
- Updated the wiki header's version badge to use a central, verified release metadata file.

Source: [PR #41](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/41).

### Legal information and privacy controls

- Published bilingual wiki-specific Legal Notice, Privacy Policy, Cookies and Terms of Use pages.
- Added a site-wide legal footer and Minecraft/Pokémon independence notices.
- Added first-party analytics opt-out controls.
- Added a contact disclosure that reveals the publisher's email only after an explicit user interaction. **It is not a guarantee against extraction from public JavaScript.**
- Covered both languages, the 404 page and legal routes in automated tests.

Source: [PR #40](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/40).

## 20 November 2026

### Search visibility and editorial content

- Improved page descriptions, canonical URLs, Open Graph metadata, social previews and reciprocal English/French `hreflang` links.
- Kept unavailable translations out of alternate-language clusters and marked the branded 404 as non-indexable.
- Improved quest navigation and worlds/dimensions guides.
- Updated the documentation for **Biome Expanded Spawns v6.4.1**, including biome-tag handling and historical spawn-ID notes.

Sources: [PR #38](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/38), [biome-tag guidance commit](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/2228c0a492), [spawn-ID clarification](https://github.com/LevelsFR/cobblemon-realms-wiki/commit/9ed272ee9e).

### OurStoryBot privacy documentation

- Clarified the public OurStoryBot privacy documentation for Minecraft logs and text-file sharing, link visibility, deletion and retention limitations.

Source: [PR #37](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/37).

## 18 November 2026

### Performance and Cloudflare routing

- Switched public HTML, CSS, JS and images to **static-first delivery**, reserving Worker execution for API, administration and selected metadata routes. Preserved D1-backed redirects and the custom 404 page.
- Reduced Minecraft server-status polling, improved caching and backoff, and avoided mistaking an upstream API failure for an offline server.
- Added or expanded Cloudflare routing and server-status regression tests.
- Improved some French CobbleSafari player-facing explanations.

Sources: [PR #35](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/35), [PR #36](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/36).

## 14 November 2026

### OurStoryBot legal pages

- Added separate English and French Terms of Service and Privacy Policy pages for **OurStoryBot**, distinct from the wiki's own legal notices.

Source: [PR #34](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/34).

## 13 October 2026

### Gym World Tour documentation

- Refreshed English and French difficulty guidance using the v6.2.1 trainer configurations, including IV/EV ranges, team sizes and battle preparation details.

Source: [PR #33](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/33).

## 6 August 2026

### Wiki site foundations

- Introduced the static Markdown-to-HTML site generator, bilingual navigation from `SUMMARY.md`, GitBook-style content components and a responsive presentation.
- Established the initial independently hosted website workflow.

Source: [PR #32](https://github.com/LevelsFR/cobblemon-realms-wiki/pull/32).

---

## Maintenance rules

- Update **both** `CHANGELOG.md` and `CHANGELOG_FR.md` when a meaningful wiki change is merged. Newest entries go first.
- Document the actual changes, date, source PR/commit and any necessary limitations. Do not invent releases or assert that a production deployment succeeded without checking.
- Never include credentials, private contact information, personal addresses, hidden administrator URLs, server IP addresses or unpublished private-repository contents.
- These files are intentionally **GitHub-only**. Do not add them to `SUMMARY.md`, the generated website, the search index or the sitemap.
