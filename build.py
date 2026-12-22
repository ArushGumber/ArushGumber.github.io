import argparse
import hashlib
import html
import json
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
SITE = "https://arushgumber.com/"
TOPICS = [
    "Representation learning", "Mechanistic interpretability", "Deep learning",
    "Large language models", "Computer vision", "Sparse autoencoders", "Evaluation of AI systems",
]
FORBIDDEN = ["double-blind", "under review", "review-vision", "review-vlm", "PRERENDER", "\u2014"]


def plain(text):
    return re.sub(r"\*\*", "", text)


def paper_url(paper):
    links = paper["links"]
    for key in ("paper", "openreview", "project", "preprint"):
        if key in links:
            return links[key]
    return SITE + "#" + paper.get("id", "publications")


def author(name, me):
    name = re.sub(r"[*†]", "", name)
    if name == me:
        return {"@type": "Person", "@id": SITE + "#person", "name": "Arush Gumber"}
    return {"@type": "Person", "name": name}


def structured_data(data, papers):
    profile = data["profile"]
    person = {
        "@type": "Person",
        "@id": SITE + "#person",
        "name": profile["name"],
        "url": SITE,
        "image": f"{SITE}images/{profile['photo']['file']}.jpg",
        "description": plain(profile["bio"][0]),
        "affiliation": {
            "@type": "CollegeOrUniversity",
            "name": "Indraprastha Institute of Information Technology Delhi",
            "alternateName": "IIIT-Delhi",
            "url": "https://www.iiitd.ac.in/",
        },
        "knowsAbout": TOPICS,
        "award": [f"{a['title']} ({a['year']})" for a in data["awards"]],
        "sameAs": [profile["links"][k] for k in ("scholar", "github", "linkedin")]
        + [e["link"] for e in data["experience"] if "shiba-ai.jp/team" in e.get("link", "")],
    }
    page = {
        "@type": "ProfilePage",
        "@id": SITE,
        "url": SITE,
        "name": profile["name"],
        "dateModified": data["updated"],
        "mainEntity": {"@id": SITE + "#person"},
    }
    articles = [
        {
            "@type": "ScholarlyArticle",
            "headline": p["title"],
            "name": p["title"],
            "abstract": plain(p["summary"]),
            "author": [author(n, profile["self"]) for n in p["authors"].split(", ")],
            "datePublished": str(p["year"]),
            "publication": ", ".join(filter(None, [p["venue"], p.get("venueLong")])),
            "url": paper_url(p),
        }
        for p in papers
    ]
    graph = {"@context": "https://schema.org", "@graph": [page, person] + articles}
    return json.dumps(graph, ensure_ascii=False, indent=1).replace("</", "<\\/")


def llms_text(data, papers):
    profile = data["profile"]
    out = [f"# {profile['name']}", "", f"> {plain(profile['degree'])} {profile['claim']}", ""]
    for paragraph in profile["bio"]:
        out += [plain(paragraph), ""]
    out += ["## Links", "", f"- [Website]({SITE})"]
    out += [f"- [{n}]({profile['links'][k]})" for n, k in
            (("Google Scholar", "scholar"), ("GitHub", "github"), ("LinkedIn", "linkedin"))]
    out += [f"- Email: {profile['email']}", "", "## Research questions", ""]
    for q in data["questions"]:
        out += [f"### {q['title']}", "", plain(q["text"]), "", plain(q["evidence"]), "", "Next: " + plain(q["next"]), ""]
    out += ["## Publications", "", "Matching * or † marks equal contribution.", ""]
    for p in papers:
        venue = ", ".join(filter(None, [p["venue"], p.get("venueLong"), p.get("status")]))
        authors = p["authors"].replace("*", "\\*")
        out.append(f"- [{p['title']}]({paper_url(p)}). {authors}. {venue}. {plain(p['summary'])}")
    out += ["", "## Experience", ""]
    out += [f"- {e['title']} ({e['dates']}). {plain(e['detail'])}" for e in data["experience"]]
    out += [f"- {c['role']}, {c['name']} ({c['dates']}). {plain(c['detail'])}" for c in data["companies"]]
    out += ["", "## Awards", ""]
    out += [f"- {a['title']} ({a['year']}). {plain(a['text'])}" for a in data["awards"]]
    out += ["", "## Teaching, mentoring and service", ""]
    out += [f"- {s['label']}: {plain(s['text'])}" for s in data["service"]]
    out += ["", "## Selected projects", ""]
    out += [f"- {p['title']}. {plain(p['built'])}" for p in data["projects"]]
    return "\n".join(out) + "\n"


def render(shell, data):
    script = (ROOT / "js/app.js").read_text()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.route("**/*", lambda route: route.abort())
        page.set_content(re.sub(r"(?s)<script.*?</script>", "", shell), wait_until="commit")
        page.evaluate("d => { window.PRERENDER = d }", data)
        page.evaluate(script)
        body = page.evaluate("[...document.getElementById('main').children].map(n => n.outerHTML).join('\\n')")
        stamp = page.evaluate("document.getElementById('stamp').textContent")
        browser.close()
    return body, stamp


def swap(pattern, value, text):
    text, count = re.subn(pattern, lambda m: m.group(1) + value + m.group(2), text, flags=re.S)
    if count != 1:
        sys.exit(f"index.html: expected one match for {pattern}")
    return text


def digest(path):
    return hashlib.sha256((ROOT / path).read_bytes()).hexdigest()[:10]


def build():
    data = json.loads((ROOT / "data/content.json").read_text())
    papers = [p for p in data["publications"] if p["tier"] != "review"]
    page = swap(r'(<main id="main">).*?(</main>)', "", (ROOT / "index.html").read_text())
    body, stamp = render(page, data)
    page = swap(r'(<main id="main">).*?(</main>)', "\n" + body + "\n", page)
    page = swap(r'(<span class="stamp" id="stamp">).*?(</span>)', html.escape(stamp), page)
    page = swap(r'(<script type="application/ld\+json">).*?(</script>)', "\n" + structured_data(data, papers) + "\n", page)
    page = swap(r'(href="css/styles\.css)[^"]*(")', "?v=" + digest("css/styles.css"), page)
    page = swap(r'(src="js/app\.js)[^"]*(")', "?v=" + digest("js/app.js"), page)
    sitemap = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"  <url><loc>{SITE}</loc><lastmod>{data['updated']}</lastmod></url>\n</urlset>\n"
    )
    files = {"index.html": page, "llms.txt": llms_text(data, papers), "sitemap.xml": sitemap}
    for name, text in files.items():
        for word in FORBIDDEN:
            if word.lower() in text.lower():
                sys.exit(f"{name}: contains '{word}'")
        for p in data["publications"]:
            if p["tier"] == "review" and (p["title"] in text or p["summary"] in text):
                sys.exit(f"{name}: contains an entry that is under review")
            if p["tier"] != "review" and name != "sitemap.xml" and html.escape(p["title"], quote=False) not in text:
                sys.exit(f"{name}: missing {p['title']}")
    return files


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    check = parser.parse_args().check
    stale = []
    for name, text in build().items():
        path = ROOT / name
        if not path.exists() or path.read_text() != text:
            stale.append(name)
            if not check:
                path.write_text(text)
    if check and stale:
        sys.exit("Run python3 build.py first. Out of date: " + ", ".join(stale))
    print("up to date" if not stale else "wrote " + ", ".join(stale))


if __name__ == "__main__":
    main()
