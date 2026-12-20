#!/usr/bin/env python3
"""Share tags, analytics, sitemap.xml and robots.txt for the site, from the pages themselves.

Pages are found by following internal links from index.html, so a new project card
on the home page is picked up without editing this file. For each page the script
reads <title> and <meta name="description"> and writes a block of canonical,
Open Graph and Twitter tags between <!-- seo --> and <!-- /seo -->.
Every page found (SKIP pages too) also gets the one-line Google Analytics include
right after <meta charset>, if it is missing. See "Analytics" in README.md.

    python3 tools/seo.py           # write tags, sitemap.xml, robots.txt
    python3 tools/seo.py --check   # exit 1 if anything is missing or out of date

The GitHub Action in .github/workflows/seo.yml runs this on every push to main.
"""
import argparse
import html
import re
import subprocess
import sys
from pathlib import Path
from urllib.parse import urldefrag

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://yaroslavry.github.io/"
SITE_NAME = "Yaroslav Ry"
DEFAULT_IMAGE = "assets/share.jpg"  # 1200x630, used when a page has no image of its own

# Pages with their own 1200x630 share image (path relative to the repo root).
# Make new ones with tools/share_shot.mjs.
IMAGES = {
    "bio.html": "assets/share/bio.jpg",
    "gallery.html": "assets/share/gallery.jpg",
    "graph.html": "assets/share/graph.jpg",
    "projects/glyphs/index.html": "assets/share/glyphs.jpg",
    "projects/minefield/index.html": "assets/share/minefield.jpg",
    "neuronJS/index.html": "assets/share/neuronJS.jpg",
    "projects/fourier-mellin/index.html": "assets/share/fourier-mellin.jpg",
    "projects/light-and-form/index.html": "assets/share/light-and-form.jpg",
    "projects/flame-head/index.html": "assets/share/flame-head.jpg",
    "projects/shadow-hand/index.html": "projects/shadow-hand/media/share.jpg",
    "projects/shadow-hand/how-it-works.html": "projects/shadow-hand/media/share-how-it-works.jpg",
}
IMAGE_ALT = {
    "bio.html": "Yaroslav Ryndyk's bio page: AI / machine learning engineer, career timeline and tools",
    "gallery.html": "Gallery page with a digital portrait",
    "graph.html": "Force-directed graph of corvie.ai articles grouped by topic",
    "projects/glyphs/index.html": "Glyph animation: a field of random glyphs with fading trails",
    "projects/minefield/index.html": "Minefield board beside the explanation of the convolution that counts neighbours",
    "neuronJS/index.html": "Neural Network Playground: connected neurons on a dark background",
    "projects/fourier-mellin/index.html": "Fourier–Mellin Transform explainer with its shape, scale and rotation controls",
    "projects/light-and-form/index.html": "A 3D-scanned bust under a painterly two-tone light, beside the lighting panel",
    "projects/flame-head/index.html": "FLAME 3D head on a pedestal in a room, with coloured light handles and presets",
    "projects/shadow-hand/index.html": "Simulated Shadow Hand gripping a ball beside its tactile and self-calibration dashboards",
    "projects/shadow-hand/how-it-works.html": "Interactive figure: finger chord against path gives the curl signal that drives the robot finger",
}
# Linked pages left out of tags and sitemap (work in progress elsewhere).
SKIP = {"projects/gnm-head/index.html"}
# Kept out of search engines.
DISALLOW = ["/portfolio-rebuild/", "/portfolio-rebuild%202/", "/tests/", "/data/", "/tools/"]

# Google Analytics: the ID and loader live in js/analytics.js; pages only include it.
ANALYTICS_TAG = '<script src="/js/analytics.js" async></script><!-- Google Analytics, see js/analytics.js -->'
# Pages that must never get the analytics include (repo-relative paths).
NO_ANALYTICS = set()

TITLE_SUFFIX = re.compile(r"\s+[—–-]\s+Yaroslav (Ry|Ryndyk)$")
BLOCK = re.compile(r"\n?<!-- seo -->.*?<!-- /seo -->\n?", re.S)
HREF = re.compile(r'href="([^"]+)"')


def crawl(skip=SKIP):
    seen, todo = [], ["index.html"]
    while todo:
        page = todo.pop(0)
        if page in seen or page in skip or not (ROOT / page).is_file():
            continue
        seen.append(page)
        base = (ROOT / page).parent
        for href in HREF.findall((ROOT / page).read_text()):
            href = urldefrag(href)[0]
            if not href or re.match(r"^[a-z]+:|^//", href):
                continue
            target = (base / href).resolve()
            if target.is_dir():
                target = target / "index.html"
            if target.suffix != ".html" or ROOT not in target.parents:
                continue
            todo.append(target.relative_to(ROOT).as_posix())
    return seen


def url(page):
    return SITE + (page[: -len("index.html")] if page.endswith("index.html") else page)


def meta(text, pattern):
    m = re.search(pattern, text, re.S)
    return html.unescape(m.group(1).strip()) if m else None


def block(page, text):
    title = meta(text, r"<title>(.*?)</title>")
    desc = meta(text, r'<meta name="description" content="([^"]*)"')
    if not title or not desc:
        return None, f"{page}: needs <title> and <meta name=\"description\">"
    image = IMAGES.get(page, DEFAULT_IMAGE)
    alt = IMAGE_ALT.get(page, f"{SITE_NAME}: interactive projects")
    kind = "website" if page == "index.html" else "article"
    t = html.escape(TITLE_SUFFIX.sub("", title))
    d = html.escape(desc)
    rows = [
        f'<link rel="canonical" href="{url(page)}">',
        f'<meta property="og:site_name" content="{SITE_NAME}">',
        f'<meta property="og:type" content="{kind}">',
        f'<meta property="og:url" content="{url(page)}">',
        f'<meta property="og:title" content="{t}">',
        f'<meta property="og:description" content="{d}">',
        f'<meta property="og:image" content="{SITE}{image}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{html.escape(alt)}">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{t}">',
        f'<meta name="twitter:description" content="{d}">',
        f'<meta name="twitter:image" content="{SITE}{image}">',
    ]
    return "<!-- seo -->\n" + "\n".join(rows) + "\n<!-- /seo -->\n", None


def with_block(text, new):
    text = BLOCK.sub("\n", text, count=1)
    # hand-written tags of the same kind would duplicate the block
    text = re.sub(r'<link rel="canonical"[^>]*>\n|<meta (property="og:|name="twitter:)[^>]*>\n', "", text)
    m = re.search(r'<meta name="description"[^>]*>\n', text)
    return text[: m.end()] + new + text[m.end():]


def with_analytics(page, text):
    """Insert the analytics include after <meta charset> (or <head>) if it is missing."""
    if page in NO_ANALYTICS or "/js/analytics.js" in text:
        return text, None
    if "googletagmanager.com/gtag/js" in text:
        return text, f"{page}: has an inline gtag snippet; remove it, js/analytics.js replaces it"
    m = re.search(r"<meta charset[^>]*>[ \t]*\n?", text, re.I) or re.search(r"<head(\s[^>]*)?>[ \t]*\n?", text, re.I)
    if not m:
        return text, f"{page}: no <head> to put the analytics include in"
    sep = "" if m.group(0).endswith("\n") else "\n"
    return text[:m.end()] + sep + ANALYTICS_TAG + "\n" + text[m.end():], None


def lastmod(page):
    out = subprocess.run(["git", "log", "-1", "--format=%cs", "--", page],
                         cwd=ROOT, capture_output=True, text=True).stdout.strip()
    return out or None


def sitemap(pages):
    rows = []
    for p in pages:
        mod = lastmod(p)
        rows.append(f"  <url>\n    <loc>{url(p)}</loc>\n" + (f"    <lastmod>{mod}</lastmod>\n" if mod else "") + "  </url>")
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(rows) + "\n</urlset>\n")


def robots():
    return "User-agent: *\n" + "".join(f"Disallow: {d}\n" for d in DISALLOW) + f"\nSitemap: {SITE}sitemap.xml\n"


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--check", action="store_true", help="change nothing; exit 1 if out of date")
    args = ap.parse_args()

    pages, errors, changed = crawl(), [], []
    all_pages = crawl(skip=set())  # analytics: every linked page, SKIP ones included
    for p in all_pages:
        text = (ROOT / p).read_text()
        out = text
        if p in pages:
            new, err = block(p, text)
            if err:
                errors.append(err)
            else:
                out = with_block(out, new)
        out, err = with_analytics(p, out)
        if err:
            errors.append(err)
        if out != text:
            changed.append(p)
            if not args.check:
                (ROOT / p).write_text(out)
    for name, body in (("sitemap.xml", sitemap(pages)), ("robots.txt", robots())):
        f = ROOT / name
        if not f.exists() or f.read_text() != body:
            changed.append(name)
            if not args.check:
                f.write_text(body)
    for img in {DEFAULT_IMAGE, *IMAGES.values()}:
        if not (ROOT / img).is_file():
            errors.append(f"missing share image {img}")

    print(f"{len(pages)} pages: " + ", ".join(pages))
    print(f"analytics checked on {len(all_pages)} linked pages (unlinked pages are not seen)")
    if changed:
        print(("out of date: " if args.check else "updated: ") + ", ".join(changed))
    for e in errors:
        print("error:", e, file=sys.stderr)
    sys.exit(1 if errors or (args.check and changed) else 0)


if __name__ == "__main__":
    main()
