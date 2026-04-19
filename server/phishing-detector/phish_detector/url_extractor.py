import re
from html.parser import HTMLParser
from urllib.parse import urlparse
from dataclasses import dataclass, field

_URL_RE = re.compile(
    r"https?://[^\s\[\]<>\"')\u200b]+"
    r"|ftp://[^\s\[\]<>\"')\u200b]+",
    re.IGNORECASE,
)


@dataclass
class ExtractedURL:
    url: str
    source: str = "text"      # "text" | "href" | "img_src"
    display_text: str = ""    # anchor inner text
    mismatch: bool = False    # display URL ≠ actual href


class _AnchorParser(HTMLParser):
    """Walks HTML and collects all <a href> and <img src> URLs."""

    def __init__(self):
        super().__init__()
        self.results = []
        self._href = ""
        self._text = []
        self._in_a = False

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if tag == "a" and "href" in d:
            href = d["href"].strip()
            if href.lower().startswith(("http", "ftp", "//")):
                self._href, self._text, self._in_a = href, [], True
        elif tag == "img" and "src" in d:
            src = d["src"].strip()
            if src.lower().startswith(("http", "ftp")):
                self.results.append(ExtractedURL(url=src, source="img_src"))

    def handle_data(self, data):
        if self._in_a:
            self._text.append(data)

    def handle_endtag(self, tag):
        if tag == "a" and self._in_a:
            display = "".join(self._text).strip()
            eu = ExtractedURL(url=self._href, source="href", display_text=display)
            # Mismatch: anchor text looks like a URL but differs from href
            m = _URL_RE.search(display)
            if m:
                disp_url = m.group(0).rstrip(".,;")
                if disp_url.lower().rstrip("/") != self._href.lower().rstrip("/"):
                    eu.mismatch = True
            self.results.append(eu)
            self._in_a = False


def extract_urls(plain: str, html: str) -> list:
    """Extract unique URLs from both plain-text and HTML parts."""
    seen, results = set(), []

    if html:
        p = _AnchorParser()
        p.feed(html)
        for eu in p.results:
            key = eu.url.lower().rstrip("/")
            if key not in seen:
                seen.add(key); results.append(eu)

    for src in (plain, html):
        if not src: continue
        for m in _URL_RE.finditer(src):
            raw = m.group(0).rstrip(".,;)")
            key = raw.lower().rstrip("/")
            if key not in seen:
                seen.add(key)
                results.append(ExtractedURL(url=raw, source="text"))

    return results
    