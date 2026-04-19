import json
import email
from dataclasses import dataclass, field

from .url_extractor import ExtractedURL
from .url_checker   import URLCheckResult
from .heuristics    import HeuristicResult

# ANSI color codes
RESET  = "\033[0m";  BOLD   = "\033[1m";  DIM    = "\033[2m"
RED    = "\033[91m"; YELLOW = "\033[93m"; GREEN  = "\033[92m"
CYAN   = "\033[96m"; WHITE  = "\033[97m"

def _c(text, *codes): return "".join(codes) + text + RESET


@dataclass
class AnalysisReport:
    subject:     str = ""
    sender:      str = ""
    date:        str = ""
    urls:        list = field(default_factory=list)
    url_results: dict = field(default_factory=dict)
    heuristics:  list = field(default_factory=list)
    score:       int  = 0
    verdict:     str  = "SAFE"


def _compute_score(report: AnalysisReport):
    s = 0
    # Each malicious URL = +40 points (max 80)
    s += min(sum(1 for r in report.url_results.values() if r.is_malicious) * 40, 80)
    # Heuristics: HIGH=+20, MEDIUM=+10, LOW=+5
    for h in report.heuristics:
        s += {"high": 20, "medium": 10}.get(h.severity, 5)
    # Anchor mismatch: +15 per occurrence
    s += sum(1 for u in report.urls if u.mismatch) * 15

    report.score   = min(s, 100)
    report.verdict = ("PHISHING"   if report.score >= 60 else
                      "SUSPICIOUS" if report.score >= 25 else
                      "SAFE")


def build_report(msg, urls, url_results, heuristics_list) -> AnalysisReport:
    r = AnalysisReport(
        subject=str(msg.get("Subject", "(no subject)")),
        sender =str(msg.get("From",    "(unknown)")),
        date   =str(msg.get("Date",    "(unknown)")),
        urls=urls, url_results=url_results, heuristics=heuristics_list,
    )
    _compute_score(r)
    return r


def print_report(report: AnalysisReport):
    w = 70
    print()
    print(_c("═" * w, BOLD, CYAN))
    print(_c(" PHISHING EMAIL DETECTOR — ANALYSIS REPORT", BOLD, WHITE))
    print(_c("═" * w, BOLD, CYAN))
    print(f"\n{_c('Subject :', BOLD)} {report.subject}")
    print(f"{_c('From    :', BOLD)} {report.sender}")
    print(f"{_c('Date    :', BOLD)} {report.date}\n")
    print(_c("─" * w, DIM))

    col = RED if report.score >= 60 else (YELLOW if report.score >= 25 else GREEN)
    bar = "█" * (report.score // 5) + "░" * (20 - report.score // 5)
    print(f"\n  Risk Score : {_c(bar, col)}  {_c(str(report.score)+'/100', BOLD, col)}")

    badge = {
        "PHISHING":   _c("  ⛔  PHISHING  ",   BOLD, RED),
        "SUSPICIOUS": _c("  ⚠️   SUSPICIOUS  ", BOLD, YELLOW),
        "SAFE":       _c("  ✅  SAFE  ",        BOLD, GREEN),
    }.get(report.verdict, report.verdict)
    print(f"  Verdict    : {badge}\n")

    # URLs section
    print(_c("─" * w, DIM))
    print(_c(f"\n  URLs detected ({len(report.urls)})\n", BOLD, WHITE))
    for eu in report.urls:
        res = report.url_results.get(eu.url)
        if res and res.is_malicious:
            status = _c("⛔ MALICIOUS", BOLD, RED) + _c(f" [{', '.join(res.sources)}]", DIM)
        elif eu.mismatch:
            status = _c("⚠  MISMATCH", BOLD, YELLOW)
        else:
            status = _c("✓  clean", GREEN)
        short = eu.url[:60] + "…" if len(eu.url) > 60 else eu.url
        print(f"  {status}")
        print(f"  {_c(short, CYAN)}")
        if eu.mismatch:
            print(f"  {_c('Display: ' + eu.display_text[:60], YELLOW)}")
        print()

    # Heuristics section
    print(_c("─" * w, DIM))
    print(_c(f"\n  Heuristic flags ({len(report.heuristics)})\n", BOLD, WHITE))
    sev_col = {"high": RED, "medium": YELLOW, "low": CYAN}
    for h in report.heuristics:
        col = sev_col.get(h.severity, WHITE)
        print(f"  {_c('['+h.severity.upper()+']', BOLD, col)} {_c(h.flag, BOLD)}")
        print(f"  {_c(h.detail, DIM)}\n")

    print(_c("═" * w, BOLD, CYAN))
    print()


def export_json(report: AnalysisReport, path: str):
    """Save the full report to a JSON file."""
    data = {
        "subject": report.subject, "sender": report.sender,
        "date": report.date, "score": report.score, "verdict": report.verdict,
        "urls": [{
            "url": u.url, "mismatch": u.mismatch,
            "malicious": report.url_results.get(u.url, URLCheckResult(u.url)).is_malicious,
            "threat_type": report.url_results.get(u.url, URLCheckResult(u.url)).threat_type,
        } for u in report.urls],
        "heuristics": [{"flag": h.flag, "detail": h.detail, "severity": h.severity}
                        for h in report.heuristics],
    }
    with open(path, "w") as f:
        json.dump(data, f, indent=2)
    print(f"[+] Report saved to {path}")