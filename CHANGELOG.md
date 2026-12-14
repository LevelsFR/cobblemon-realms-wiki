# Cobblemon Realms Wiki Changelog

> **Repository-only maintenance history.** This document tracks changes to the **wiki**, not Cobblemon Realms modpack releases. It is public to anyone viewing this GitHub repository but is intentionally **excluded from the generated website, wiki search, navigation and sitemap**. For the modpack release history, use the [official wiki](https://wiki.cobblemon-realms.com/version-history).

## 14 December 2026

## 13 December 2026

### SEO Growth V4: Our Story project discovery

- Added a bilingual Our Story Collection section to the existing Mod Guides index, with official links for seven LevelsFR projects.
- Distinguished independently published releases from versions verified in the Realms 6.3 server packs; added official PokéBadges links to the trainer progression guides.
- Preserved existing navigation, page URLs and metadata. No unverified official server onboarding instructions were introduced.


## 12 December 2026

### SEO Growth V3: verified gameplay documentation

- Refreshed nine English/French guide pairs using the shipped Realms 6.3 archives and mod sources: CobbleSafari, Hyperspace Donuts, Dream Catcher, Dream String, Baby Legends, CobbleWorkers, Cobbreeding, Johto legendary Pokémon and trainer progression.
- Corrected Delcalf evolution conditions, Cobbreeding egg settings, Safari and Dream item explanations, and distinctions between Ho-Oh summoning systems.
- Clarified trainer troubleshooting and the difference between shipped configuration and live server settings, which were not independently verified.


### SEO Growth V2: canonical links and topic navigation

- Normalized internal article links to canonical destinations while preserving fragments, language routes and historical redirects.
- Improved contextual navigation between eight guide pairs, including beginner guidance, forms, spawns, Safari and legendary content.
- Added canonical-link regression tests and an internal-link graph audit. Preserved sitemap membership and intentionally excluded routes.


### SEO Growth V1: search relevance

- Improved titles and descriptions where appropriate and clarified content for CobbleSafari, CobbleWorkers, Dream String, Black Tyranitar and trainer progression.
- Strengthened contextual links between Dream String and Dream Catcher and between Pokémon Forms and Baby Legends.
- Updated seven bilingual guide pairs without adding competing landing pages.


### SEO Foundation: accessibility and indexing reliability

- Corrected duplicate SEO metadata, image alternatives, multiple H1 headings and malformed internal links.
- Applied targeted indexing policies to internal editorial documentation and incomplete Distortion World guides while preserving existing canonical URLs and historical redirects.
- Updated the build, SEO regression checks and Wrangler dependency. These improvements do not guarantee search rankings.


## 6 December 2026

### Riding guide: Ride+ 1.4.2

- Updated both riding guides to document the visual rider-position calibrations of twelve existing mounts.
- Preserved movement styles, riding statistics and seat counts; these are not twelve new mounts.
- Updated the source-version references while retaining the distinction between standalone Ride+ and the version installed in a particular modpack release.


## 4 December 2026

### Riding guide: Ride+ 1.4.1

- Expanded the bilingual catalogue to 281 Pokémon/form entries, including Celesteela as a one-seat flying mount and a separate entry for the already supported Galarian Rapidash.
- Documented the Fabric startup fix in the standalone Ride+ release.


## 3 December 2026

### Riding guide: Ride+ 1.4.0

- Updated the bilingual riding catalogue from 264 to 279 Pokémon/form entries, including twelve species and three form extensions.
- Documented Mega Gengar, Mega Rayquaza and Galarian Moltres, with source-version and installed-version caveats.


## 23 November 2026

## 22 November 2026

### Google Search Console 404 remediation

- Audited all **25 legacy URLs** shown in Search Console against the actual English and French wiki sources.
- Added **24 exact permanent (301) redirects** in the Cloudflare Static Assets `_redirects` file. This covers 18 duplicated generation-guide paths, renamed CobbleSafari guides, an outdated GitBook source asset, a legacy `.md` link, and old v6 changelog paths.
- Preserved **one legitimate 404** (`/i`) because no destination could be verified.
- Kept existing canonical URLs, sitemap, bilingual routes, D1 redirects and static-first Cloudflare routing unchanged.
- Added regression tests that verify every destination exists, has the expected canonical metadata, does not create a redirect chain, and does not appear as an obsolete URL in search or sitemap.
- Corrected an accidental `undefined` in the French version-history introduction, one of the canonical destinations.
- Production deployment and Google's eventual recrawl must be verified separately.


## 21 November 2026

### Official modpack identity and legacy GitBook cleanup

- Clarified the bilingual homepage identity: **Cobblemon Realms is the independent Minecraft Pokémon modpack created by LevelsFR** as part of Our Story Collection, not a generic server network.
- Added official Full and Lite CurseForge links, more specific homepage SEO titles and descriptions, and consistent social preview titles.
- Introduced homepage-only JSON-LD for the wiki (`WebSite`), public creator pseudonym (`Person`), modpack (`CreativeWork`) and localized home pages (`WebPage`), with verifiable official profile links.
- Completed previously pending GitBook cleanup: two legacy Markdown files are excluded from public page generation, search and sitemap. Language-switch links now appear only if their destination page exists.
- Expanded automated SEO and legacy-route regression tests. These changes do **not** guarantee Google rankings or corrections to AI Overviews.


### Spawn Explorer powered by authoritative datapack JSON

- Replaced the initial changelog-based index with **149 actual natural-spawn JSON definitions** from **Cobblemon Biome Expanded Spawns v6.4.1**, pinned to an exact source revision.
- Added filters for Pokémon, rarity, biome and nighttime-only encounters; displayed raw biome IDs, level ranges, relative spawn weights, skylight constraints and links to each source definition.
- Excluded **24 optional-mod spawn files** from this standard-spawn explorer, notably Terralith compatibility data.
- Clearly distinguished the datapack's **v6.4.1** version from the last verified publicly released modpack version (**v6.3**).
- Extended automated source-data, build and SEO checks.


### New-player experience, guides and biome cleanup

- Published an interactive **Start Here** checklist in English and French. Checklist state is saved only in the visitor's browser.
- Added the first Spawn Explorer version and a bilingual guide index, replacing the obsolete Mod Guides placeholders.
- Removed outdated Terralith biome references from generation and Legendary Monuments guide tables in both languages.
- Preserved upstream native biome-tag reference entries where they document **optional compatibility**, with explanations that these do not represent installed biomes.
- Added a bilingual preparation guide for the **planned v6.4 removal of Create**, while preserving accurate documentation for **Full v6.3**, where Create remains included.
- Updated the wiki header's version badge to use a central, verified release metadata file.


### Legal information and privacy controls

- Published bilingual wiki-specific Legal Notice, Privacy Policy, Cookies and Terms of Use pages.
- Added a site-wide legal footer and Minecraft/Pokémon independence notices.
- Added first-party analytics opt-out controls.
- Added a contact disclosure that reveals the publisher's email only after an explicit user interaction. **It is not a guarantee against extraction from public JavaScript.**
- Covered both languages, the 404 page and legal routes in automated tests.


## 20 November 2026

### Search visibility and editorial content

- Improved page descriptions, canonical URLs, Open Graph metadata, social previews and reciprocal English/French `hreflang` links.
- Kept unavailable translations out of alternate-language clusters and marked the branded 404 as non-indexable.
- Improved quest navigation and worlds/dimensions guides.
- Updated the documentation for **Biome Expanded Spawns v6.4.1**, including biome-tag handling and historical spawn-ID notes.


### OurStoryBot privacy documentation

- Clarified the public OurStoryBot privacy documentation for Minecraft logs and text-file sharing, link visibility, deletion and retention limitations.


## 18 November 2026

### Performance and Cloudflare routing

- Switched public HTML, CSS, JS and images to **static-first delivery**, reserving Worker execution for API, administration and selected metadata routes. Preserved D1-backed redirects and the custom 404 page.
- Reduced Minecraft server-status polling, improved caching and backoff, and avoided mistaking an upstream API failure for an offline server.
- Added or expanded Cloudflare routing and server-status regression tests.
- Improved some French CobbleSafari player-facing explanations.


## 14 November 2026

### OurStoryBot legal pages

- Added separate English and French Terms of Service and Privacy Policy pages for **OurStoryBot**, distinct from the wiki's own legal notices.


## 13 October 2026

### Gym World Tour documentation

- Refreshed English and French difficulty guidance using the v6.2.1 trainer configurations, including IV/EV ranges, team sizes and battle preparation details.


## 6 August 2026

### Wiki site foundations

- Introduced the static Markdown-to-HTML site generator, bilingual navigation from `SUMMARY.md`, GitBook-style content components and a responsive presentation.
- Established the initial independently hosted website workflow.


---

## Maintenance rules

- Update **both** `CHANGELOG.md` and `CHANGELOG_FR.md` when a meaningful wiki change is merged. Newest entries go first.
- Document the actual changes, date, source PR/commit and any necessary limitations. Do not invent releases or assert that a production deployment succeeded without checking.
- Never include credentials, private contact information, personal addresses, hidden administrator URLs, server IP addresses or unpublished private-repository contents.
- These files are intentionally **GitHub-only**. Do not add them to `SUMMARY.md`, the generated website, the search index or the sitemap.
