from __future__ import annotations

from argparse import ArgumentParser
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

from sync_inventory_replay import read_asset


ROOT = Path(__file__).resolve().parents[1]


class ReferenceParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.references: list[str] = []
        self.ids: set[str] = set()
        self.lang = ""

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        if tag == "html":
            self.lang = values.get("lang", "")
        if values.get("id"):
            self.ids.add(values["id"])
        reference = values.get("href") or values.get("src")
        if reference:
            self.references.append(reference)


def parse_html(path: Path) -> tuple[ReferenceParser, str]:
    parser = ReferenceParser()
    source = path.read_text(encoding="utf-8")
    parser.feed(source)
    return parser, source


def check_html(relative_path: str, expected_lang: str) -> None:
    path = ROOT / relative_path
    parser, source = parse_html(path)
    missing = []
    for reference in parser.references:
        url = urlsplit(reference)
        if url.scheme or url.netloc:
            continue
        target = (path.parent / unquote(url.path)).resolve() if url.path else path
        if target.is_dir():
            target /= "index.html"
        if not target.is_file():
            missing.append(reference)
        elif url.fragment and target.suffix == ".html":
            target_parser = parser if target == path else parse_html(target)[0]
            if unquote(url.fragment) not in target_parser.ids:
                missing.append(reference)
    print(f"{relative_path}: lang={parser.lang}, references={len(parser.references)}, missing={missing}")
    if parser.lang != expected_lang or missing:
        raise AssertionError(f"HTML validation failed: {relative_path}")
    if relative_path in {"en/index.html", "en/drivemate.html"}:
        untranslated = re.findall(r"[\u3400-\u9fff]+", source.replace("中文", ""))
        if untranslated:
            raise AssertionError(f"Untranslated Chinese remains in {relative_path}: {untranslated}")


def check_pdf(relative_path: str, expected_pages: int, required_links: tuple[str, ...] = ()) -> None:
    from pypdf import PdfReader

    reader = PdfReader(ROOT / relative_path)
    links = []
    for page in reader.pages:
        for annotation in page.get("/Annots", []):
            action = annotation.get_object().get("/A")
            if action and action.get("/URI"):
                links.append(str(action.get("/URI")))
    missing_links = [link for link in required_links if link not in links]
    print(
        f"{relative_path}: pages={len(reader.pages)}, clickable_links={len(links)}, "
        f"missing_required_links={missing_links}"
    )
    if len(reader.pages) != expected_pages or not links or missing_links:
        raise AssertionError(f"PDF validation failed: {relative_path}")


def check_assets() -> None:
    required = [
        "styles.css",
        "assets/Chen-Weixin-AI-Product-Portfolio.pdf",
        "assets/Chen-Weixin-Portfolio.pdf",
        "assets/DriveMate-Concept-Proposal.pdf",
        "assets/Chen-Weixin-AI-Product-Portfolio-EN.pdf",
        "assets/Chen-Weixin-Portfolio-EN.pdf",
        "assets/DriveMate-Concept-EN.pdf",
        "assets/screenshots/auto-01-home.jpg",
        "assets/screenshots/auto-02-result.jpg",
        "assets/screenshots/auto-03-confirm.jpg",
        "assets/screenshots/auto-04-update.jpg",
        "assets/screenshots/radar-01-home.jpg",
        "assets/screenshots/radar-02-filter.jpg",
        "assets/screenshots/radar-03-sources.jpg",
        "assets/screenshots/radar-04-quality.jpg",
    ]
    missing = [relative for relative in required if not (ROOT / relative).is_file()]
    print(f"required_assets={len(required)}, missing={missing}")
    if missing:
        raise AssertionError(f"Missing required assets: {missing}")


def check_inventory_replay() -> None:
    replay = read_asset(ROOT / "assets/inventory-replay-data.js")
    reference = f"/blob/{replay['revision']}/docs/workflow-evaluation.json"
    for relative in ("auto-lifeos.html", "en/auto-lifeos.html"):
        html = (ROOT / relative).read_text(encoding="utf-8")
        if reference not in html:
            raise AssertionError(f"{relative} does not cite the source of its replay data.")
        for scenario in replay["scenarios"]:
            if f'value="{scenario}"' not in html:
                raise AssertionError(f"{relative} is missing replay scenario {scenario}.")
    print(f"Both Auto-LifeOS pages cite replay source {replay['revision']}.")


if __name__ == "__main__":
    cli = ArgumentParser(description="Check portfolio pages and their linked artifacts.")
    cli.add_argument("--html-only", action="store_true", help="Check pages and assets without inspecting PDF contents.")
    cli.add_argument("--site-dir", type=Path, default=ROOT, help="Check the staged Pages artifact.")
    args = cli.parse_args()
    ROOT = args.site_dir.resolve()
    check_assets()
    html_files = sorted((*ROOT.glob("*.html"), *ROOT.glob("en/*.html")))
    for page in html_files:
        relative_path = page.relative_to(ROOT).as_posix()
        check_html(relative_path, "en" if relative_path.startswith("en/") else "zh-CN")
    check_inventory_replay()
    if args.html_only:
        print("HTML validation passed.")
        raise SystemExit(0)
    check_pdf("assets/Chen-Weixin-AI-Product-Portfolio.pdf", 7)
    check_pdf("assets/Chen-Weixin-Portfolio.pdf", 7)
    check_pdf("assets/DriveMate-Concept-Proposal.pdf", 2)
    check_pdf(
        "assets/Chen-Weixin-AI-Product-Portfolio-EN.pdf",
        7,
        required_links=(
            "https://lincoln3079938241-coder.github.io/weixin-ai-product-portfolio/en/",
            "https://github.com/lincoln3079938241-coder",
            "https://auto-lifeos-demo.streamlit.app/",
            "https://shanghai-2027-job-radar-demo.streamlit.app/",
            "mailto:Lincoln3079938241@163.com",
        ),
    )
    check_pdf(
        "assets/Chen-Weixin-Portfolio-EN.pdf",
        7,
        required_links=(
            "https://lincoln3079938241-coder.github.io/weixin-ai-product-portfolio/en/",
            "https://github.com/lincoln3079938241-coder",
            "https://auto-lifeos-demo.streamlit.app/",
            "https://shanghai-2027-job-radar-demo.streamlit.app/",
            "mailto:Lincoln3079938241@163.com",
        ),
    )
    check_pdf(
        "assets/DriveMate-Concept-EN.pdf",
        2,
        required_links=(
            "https://lincoln3079938241-coder.github.io/weixin-ai-product-portfolio/en/",
            "https://lincoln3079938241-coder.github.io/weixin-ai-product-portfolio/en/drivemate.html",
        ),
    )
    print("Static validation passed.")
