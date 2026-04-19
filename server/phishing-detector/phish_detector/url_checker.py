import time
import requests
from dataclasses import dataclass, field
from typing import Optional

@dataclass
class URLCheckResult:
    url: str
    is_malicious: bool = False
    threat_type: str = ""
    sources: list = field(default_factory=list)
    error: str = ""

_cache: dict = {}   # session cache to avoid duplicate API calls

# ─── 1. Google Safe Browsing ──────────────────────────────────

GSB_URL = "https://safebrowsing.googleapis.com/v4/threatMatches:find"

def _check_gsb(urls: list, api_key: str) -> dict:
    """Batch-check URLs with Google Safe Browsing v4 (up to 500 per call)."""
    if not api_key: return {}
    payload = {
        "client": {"clientId": "phish-detector", "clientVersion": "1.0"},
        "threatInfo": {
            "threatTypes":      ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"],
            "platformTypes":    ["ANY_PLATFORM"],
            "threatEntryTypes": ["URL"],
            "threatEntries":    [{"url": u} for u in urls],
        },
    }
    try:
        r = requests.post(GSB_URL, params={"key": api_key}, json=payload, timeout=10)
        r.raise_for_status()
        flagged = {}
        for m in r.json().get("matches", []):
            url = m["threat"]["url"]
            flagged[url] = URLCheckResult(
                url=url, is_malicious=True,
                threat_type=m.get("threatType", "UNKNOWN"),
                sources=["Google Safe Browsing"],
            )
        return flagged
    except Exception as e:
        return {u: URLCheckResult(url=u, error=str(e)) for u in urls}


# ─── 2. PhishTank ─────────────────────────────────────────────

def _check_phishtank(url: str, app_key: str = "") -> URLCheckResult:
    data = {"url": url, "format": "json"}
    if app_key: data["app_key"] = app_key
    try:
        r = requests.post("https://checkurl.phishtank.com/checkurl/",
                          data=data, timeout=10,
                          headers={"User-Agent": "phish-detector/1.0"})
        r.raise_for_status()
        res = r.json().get("results", {})
        if res.get("in_database") and res.get("valid"):
            return URLCheckResult(url=url, is_malicious=True,
                                   threat_type="PHISHING", sources=["PhishTank"])
    except Exception as e:
        return URLCheckResult(url=url, error=str(e))
    return URLCheckResult(url=url)


# ─── 3. URLhaus (abuse.ch) ────────────────────────────────────

def _check_urlhaus(url: str) -> URLCheckResult:
    try:
        r = requests.post("https://urlhaus-api.abuse.ch/v1/url/",
                          data={"url": url}, timeout=10,
                          headers={"User-Agent": "phish-detector/1.0"})
        r.raise_for_status()
        d = r.json()
        if d.get("url_status") in ("online", "offline"):
            tags = d.get("tags") or ["MALWARE"]
            return URLCheckResult(url=url, is_malicious=True,
                                   threat_type=", ".join(tags).upper(),
                                   sources=["URLhaus"])
    except Exception as e:
        return URLCheckResult(url=url, error=str(e))
    return URLCheckResult(url=url)


# ─── Public function ──────────────────────────────────────────

def check_urls(urls, gsb_api_key="", phishtank_app_key="",
               use_urlhaus=True, delay=0.3) -> dict:
    """Check a list of URLs against all enabled blocklists."""
    results = {}
    uncached = [u for u in urls if u not in _cache]
    for u in urls:
        if u in _cache: results[u] = _cache[u]

    gsb = _check_gsb(uncached, gsb_api_key) if gsb_api_key else {}

    for url in uncached:
        merged = gsb.get(url, URLCheckResult(url=url))
        if phishtank_app_key is not None:
            pt = _check_phishtank(url, phishtank_app_key)
            if pt.is_malicious:
                merged.is_malicious = True
                merged.sources.extend(pt.sources)
            time.sleep(delay)
        if use_urlhaus:
            uh = _check_urlhaus(url)
            if uh.is_malicious:
                merged.is_malicious = True
                merged.sources.extend(uh.sources)
            time.sleep(delay)
        _cache[url] = merged
        results[url] = merged

    return results