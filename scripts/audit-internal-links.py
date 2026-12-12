"""Audit generated wiki links without making requests or modifying the build."""
import argparse
from collections import Counter, defaultdict, deque
import csv
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import unicodedata
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree

ORIGIN = "https://wiki.cobblemon-realms.com"
VOID = set("area base br col embed hr img input link meta param source track wbr".split())
GRAPH_COLUMNS = ["Source URL", "Target URL", "Final canonical URL", "Link type",
                 "Anchor or fragment", "Source language", "Target language", "Topic cluster", "Region"]
HUBS = {
    "Getting Started": "/start-here",
    "Exclusive Pokémon": "/pokemons-exclusives/baby-legends",
    "Legendary Pokémon": "/pokemons-guides/legendary_monuments",
    "CobbleSafari": "/mods-guides/CobbleSafari/cobblesafari",
    "Pokémon Forms & Evolutions": "/pokemon-forms/",
    "Breeding": "/breeding/",
    "Trainers & Progression": "/pokemons-guides/levelcap-and-trainers",
    "Spawning & Exploration": "/pokemon-and-spawns",
    "Jobs & Automation": "/pokemons-guides/cobbleworkers-guide",
    "Riding & Travel": "/pokemons-guides/riding-system",
}


def locale(path):
    return "fr" if path.startswith("/fr-FR/") else "en"


def topic(path):
    path = path.removeprefix("/fr-FR")
    if path.startswith("/mods-guides/CobbleSafari/"):
        return "CobbleSafari"
    if path.startswith(("/pokemon-forms/", "/pokemon-cosmetics/")):
        return "Pokémon Forms & Evolutions"
    if path.startswith("/pokemons-exclusives/"):
        return "Exclusive Pokémon"
    if path.startswith("/breeding/"):
        return "Breeding"
    if path.startswith(("/mods-guides/legendary_monuments/", "/mods-guides/myths_and_legends/",
                        "/pokemons-guides/gen-list", "/pokemons-guides/legendary_monuments",
                        "/pokemons-guides/myths-and-legends", "/pokemons-guides/items_meca")):
        return "Legendary Pokémon"
    if path in ("/quests", "/pokemons-guides/levelcap-and-trainers"):
        return "Trainers & Progression"
    if path == "/pokemons-guides/cobbleworkers-guide":
        return "Jobs & Automation"
    if path in ("/pokemons-guides/riding-system", "/cobblemon-craft/aprijuice-guide"):
        return "Riding & Travel"
    if path.startswith(("/spawn-explorer", "/pokemon-and-spawns", "/pokemons-guides/wild-boost",
                        "/pokemons-guides/biome-tags", "/pokemons-guides/fossils",
                        "/mods-guides/rustling_spots", "/mods-guides/worlds_and_dimensions/")):
        return "Spawning & Exploration"
    if path in ("", "/", "/start-here", "/installation", "/getting-started", "/faq", "/version-history",
                "/multiplayer-servers", "/migration-create", "/report-a-bug", "/contributing"):
        return "Getting Started"
    if path.startswith("/ourstorybot/") or path in ("/cookies", "/privacy-policy", "/terms-of-use", "/legal-notice"):
        return "Legal & Reference"
    return "Other Reference"


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.stack = []
        self.edges = []
        self.ids = set()
        self.headings = []
        self.current_heading = None
        self.title_parts = []
        self.description = ""
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        classes = set((values.get("class") or "").split())
        ancestors = {label for name, labels in self.stack for label in labels}
        ancestor_tags = {name for name, labels in self.stack}
        labels = classes | {values.get("id", ""), tag}
        if values.get("id"):
            self.ids.add(values["id"])
        if tag == "a" and values.get("name"):
            self.ids.add(values["name"])
        if tag == "a" and values.get("href"):
            if "language" in classes:
                region = "language-switcher"
            elif "wiki-breadcrumb" in ancestors:
                region = "breadcrumb"
            elif {"page-toc", "mobile-toc"} & ancestors:
                region = "toc"
            elif "footer" in ancestor_tags:
                region = "footer"
            elif {"header", "nav", "related-pages", "article-pagination"} & ancestors:
                region = "navigation"
            else:
                region = "editorial" if "article" in ancestors else "navigation"
            self.edges.append((region, values["href"]))
        if tag in {"img", "source", "video", "audio", "script", "iframe"} and values.get("src"):
            self.edges.append(("asset", values["src"]))
        if tag in {"video", "audio"} and values.get("poster"):
            self.edges.append(("asset", values["poster"]))
        for attribute in ("srcset",):
            if tag in {"img", "source"} and values.get(attribute) and not values[attribute].startswith("data:"):
                self.edges.extend(("asset", candidate.split()[0])
                                  for item in values[attribute].split(",") if (candidate := item.strip()))
        if tag == "link" and values.get("href") and values.get("rel") in ("stylesheet", "icon", "preload"):
            self.edges.append(("asset", values["href"]))
        if tag == "meta" and values.get("name") == "description":
            self.description = values.get("content", "")
        if "article" in ancestors and tag in {"h1", "h2", "h3", "h4", "h5", "h6"}:
            self.current_heading = [tag, values.get("id", ""), "", "hint" not in ancestors]
            self.headings.append(self.current_heading)
        if tag not in VOID:
            self.stack.append((tag, labels))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if self.current_heading and self.current_heading[0] == tag:
            self.current_heading = None
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                return

    def handle_data(self, data):
        if self.current_heading:
            self.current_heading[2] += data
        if self.stack and self.stack[-1][0] == "title":
            self.title_parts.append(data)

    def toc(self):
        # Mirrors the standard H2/H3 TOC in wiki-enhancements.js. Additional
        # presentation-only groups/fallbacks are checked in the browser.
        eligible = [heading for heading in self.headings if heading[0] in ("h2", "h3") and heading[3]]
        if len(eligible) < 2:
            return []
        ids = set(self.ids)
        used = set()
        links = []
        for heading in eligible:
            explicit = heading[1]
            text = unicodedata.normalize("NFD", heading[2].strip())
            text = re.sub(r"[\u0300-\u036f]", "", text).lower()
            slug = explicit or re.sub(r"[^a-z0-9]+", "-", text).strip("-") or "section"
            ident, suffix = slug, 2
            occupied = ids - {explicit} if explicit else ids
            while ident in used or ident in occupied:
                ident, suffix = f"{slug}-{suffix}", suffix + 1
            links.append(ident)
            used.add(ident)
            ids.add(ident)
        return links


def html_route(file):
    return "/" + (file.removesuffix("index.html") if file == "index.html" or file.endswith("/index.html")
                  else file.removesuffix(".html"))


def audit(dist, output, label, page_index, snapshot):
    root = ElementTree.parse(dist / "sitemap.xml")
    sitemap = [urlsplit(entry.text).path for entry in root.iter() if entry.tag.endswith("}loc")]
    index = set(sitemap)
    assert len(index) == len(sitemap), "Duplicate sitemap routes"
    meta = json.loads((dist / "page-meta.json").read_text(encoding="utf-8-sig"))
    pages = {}
    aliases = {}
    for file in sorted(dist.rglob("*.html")):
        rel = file.relative_to(dist).as_posix()
        route = html_route(rel)
        if rel == "404.html":
            route = "/404.html"
        page = Page(file.read_text(encoding="utf-8-sig"))
        pages[route] = page
        aliases[route] = aliases["/" + rel] = route
        if route.endswith("/") and route != "/":
            aliases[route[:-1]] = aliases[route + "index"] = route
    assert index <= pages.keys(), "Sitemap references a missing local page"
    redirects = {}
    for line in (dist / "_redirects").read_text(encoding="utf-8-sig").splitlines():
        if line.strip() and not line.startswith("#"):
            source, target, _ = line.split()
            redirects[source] = target
    edges = defaultdict(set)
    editorial = defaultdict(set)
    inbound = defaultdict(set)
    incoming = defaultdict(set)
    aliases_seen = Counter()
    cross = Counter()
    duplicates = Counter()
    types = Counter()
    broken = Counter()
    fragments = Counter()
    toc = {route: page.toc() for route, page in pages.items()}
    for route, page in sorted(pages.items()):
        entries = list(page.edges)
        if route in index:
            prefix = "/fr-FR" if locale(route) == "fr" else ""
            short = route.removeprefix(prefix).rstrip("/") or "/"
            topics = meta.get("defaults", {}).get("topics", [])
            for rule in meta.get("rules", []):
                if re.search(rule["match"], route.rstrip("/") or "/") or re.search(rule["match"], short):
                    topics = rule.get("topics", topics)
            topics = meta.get("pages", {}).get(route.rstrip("/") or "/",
                                                  meta.get("pages", {}).get(short, {})).get("topics", topics)
            entries.append(("breadcrumb", prefix + "/"))
            if "cobblesafari" in topics:
                entries.append(("breadcrumb", prefix + HUBS["CobbleSafari"]))
            elif "legendary" in topics or "generations" in topics:
                entries.append(("breadcrumb", prefix + "/pokemons-guides/myths-and-legends-legendaries"))
            entries.extend(("toc", "#" + anchor) for anchor in toc[route])
        if route not in index:
            continue
        per_target = Counter()
        for region, href in entries:
            absolute = urljoin(ORIGIN + route, href)
            url = urlsplit(absolute)
            external = url.scheme not in ("http", "https") or url.netloc != urlsplit(ORIGIN).netloc
            path = unquote(url.path)
            canonical = None if external else aliases.get(path) or redirects.get(path)
            link_type = ("image/asset" if region == "asset" or
                         (not external and not canonical and url.path != "/" and (dist / path.lstrip("/")).is_file())
                         else ("external" if external else region))
            fragment = unquote(url.fragment)
            types[link_type] += 1
            output.writerow([ORIGIN + route, absolute, ORIGIN + canonical if canonical else "",
                             link_type, fragment, locale(route), locale(canonical) if canonical else "", topic(route), region])
            if not canonical:
                if region == "editorial" and link_type == "editorial":
                    broken[(route, href)] += 1
                continue
            if fragment and region == "editorial" and fragment not in pages[canonical].ids and fragment not in toc[canonical]:
                fragments[(route, canonical, fragment)] += 1
            if canonical in index and canonical != route and link_type != "image/asset":
                edges[route].add(canonical)
                incoming[canonical].add(route)
                if region == "editorial":
                    editorial[route].add(canonical)
                    inbound[canonical].add(route)
                    per_target[canonical] += 1
                    if url.path != canonical:
                        aliases_seen[(url.path, canonical)] += 1
                    if locale(route) != locale(canonical):
                        cross[(route, canonical)] += 1
        duplicates[route] = sum(count - 1 for count in per_target.values())

    depths = {}
    editorial_depths = {}
    for start in ("/", "/fr-FR/"):
        for destinations, walking in ((depths, edges), (editorial_depths, editorial)):
            queue = deque([(start, 0)])
            while queue:
                current, depth = queue.popleft()
                if current in destinations or locale(current) != locale(start):
                    continue
                destinations[current] = depth
                queue.extend((route, depth + 1) for route in sorted(walking[current]))
    inventory = {route: {
        "language": locale(route), "topic": topic(route), "incoming": sorted(inbound[route]),
        "outgoing": sorted(editorial[route]), "depth": depths.get(route), "editorialDepth": editorial_depths.get(route),
        "headings": [item[:3] for item in pages[route].headings], "toc": toc[route],
        "title": "".join(pages[route].title_parts), "description": pages[route].description,
    } for route in sorted(index)}
    if page_index:
        writer = csv.writer(page_index)
        writer.writerow(["Canonical URL", "Language", "Topic cluster", "Incoming article count", "Outgoing article count",
                         "Click depth", "Editorial click depth", "Related articles", "Headings and anchors", "In sitemap"])
        for route, data in inventory.items():
            writer.writerow([ORIGIN + route, data["language"], data["topic"], len(data["incoming"]), len(data["outgoing"]),
                             data["depth"], data["editorialDepth"], " | ".join(sorted(set(data["incoming"] + data["outgoing"]))),
                             json.dumps({"headings": data["headings"], "toc": data["toc"]}, ensure_ascii=False), True])
    result = {
        "label": label, "pages": len(index), "uniqueEditorialPairs": sum(map(len, editorial.values())),
        "noIncoming": Counter(locale(route) for route in index if not inbound[route]),
        "editorialVariants": sum(aliases_seen.values()), "htmlVariants": sum(n for (url, _), n in aliases_seen.items() if url.endswith(".html")),
        "variantPairs": [[*pair, count] for pair, count in sorted(aliases_seen.items())],
        "repeatedTargets": sum(duplicates.values()), "duplicatesByPage": dict(duplicates), "types": dict(types),
        "orphan": sorted(route for route in index if route not in ("/", "/fr-FR/") and not incoming[route]),
        "broken": [[*k, v] for k, v in sorted(broken.items())],
        "unresolvedFragments": [[*k, v] for k, v in sorted(fragments.items())],
        "crossLanguage": [[*k, v] for k, v in sorted(cross.items())], "inventory": inventory,
    }
    snapshot.write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({key: result[key] for key in ("label", "pages", "uniqueEditorialPairs", "noIncoming",
                                                    "editorialVariants", "htmlVariants", "repeatedTargets", "orphan",
                                                    "broken", "unresolvedFragments", "crossLanguage")}, ensure_ascii=True))



def validate(before, after):
    previous = before["inventory"]
    current = after["inventory"]
    assert current.keys() == previous.keys(), "Sitemap URL set changed"
    for route, data in current.items():
        old = previous[route]
        for field in ("heading IDs", "toc", "title", "description"):
            if field == "heading IDs":
                actual = [heading[:2] for heading in data["headings"]]
                expected = [heading[:2] for heading in old["headings"]]
            else:
                actual, expected = data[field], old[field]
            assert actual == expected, (route, field)
        if old["depth"] is not None:
            assert data["depth"] is not None and data["depth"] <= old["depth"], (route, "click depth regressed")
    assert after["editorialVariants"] == 0, after["variantPairs"]
    assert not after["broken"], after["broken"]
    assert not after["unresolvedFragments"], after["unresolvedFragments"]
    assert set(after["orphan"]) <= set(before["orphan"]), after["orphan"]
    assert {tuple(row[:2]) for row in after["crossLanguage"]} <= {
        tuple(row[:2]) for row in before["crossLanguage"]
    }, after["crossLanguage"]
    assert all(count <= before["duplicatesByPage"].get(route, 0)
               for route, count in after["duplicatesByPage"].items()), "New repeated target in an article"
    print("Sitemap, headings, metadata, destinations, fragments, locale, depth and repeats verified.")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dist", default="dist", type=Path)
    parser.add_argument("--label", required=True)
    parser.add_argument("--graph", required=True, type=Path)
    parser.add_argument("--snapshot", required=True, type=Path)
    parser.add_argument("--page-index", type=Path)
    parser.add_argument("--compare", type=Path, help="Validate against an earlier snapshot")
    args = parser.parse_args()
    args.graph.parent.mkdir(parents=True, exist_ok=True)
    with args.graph.open("w", encoding="utf-8-sig", newline="") as graph:
        writer = csv.writer(graph)
        writer.writerow(GRAPH_COLUMNS)
        if args.page_index:
            with args.page_index.open("w", encoding="utf-8-sig", newline="") as pages:
                audit(args.dist, writer, args.label, pages, args.snapshot)
        else:
            audit(args.dist, writer, args.label, None, args.snapshot)
    if args.compare:
        validate(json.loads(args.compare.read_text(encoding="utf-8")),
                 json.loads(args.snapshot.read_text(encoding="utf-8")))


if __name__ == "__main__":
    main()
