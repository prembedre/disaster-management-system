import argparse
import os
import sys
import email as emaillib
from pathlib import Path

from phish_detector import email_reader, url_extractor, url_checker, heuristics, reporter


def _analyse(msg, gsb_key, pt_key, json_dir):
    plain, html = email_reader.get_text_parts(msg)

    # 1. Extract all URLs from body
    urls = url_extractor.extract_urls(plain, html)
    url_strings = [u.url for u in urls]

    # 2. Check URLs against blocklist APIs
    url_results = {}
    if url_strings:
        print(f"[*] Checking {len(url_strings)} URL(s) against blocklists…")
        url_results = url_checker.check_urls(
            url_strings,
            gsb_api_key=gsb_key,
            phishtank_app_key=pt_key if pt_key is not None else "",
            use_urlhaus=True,
        )

    # 3. Run heuristic checks on headers + body
    flags = heuristics.run_all(msg, plain, url_strings)

    # 4. Build report and print to terminal
    report = reporter.build_report(msg, urls, url_results, flags)
    reporter.print_report(report)

    # 5. Optionally save JSON report
    if json_dir:
        Path(json_dir).mkdir(parents=True, exist_ok=True)
        subject_slug = "".join(
            c if c.isalnum() else "_" for c in str(msg.get("Subject", "email"))
        )[:40]
        reporter.export_json(report, os.path.join(json_dir, f"{subject_slug}.json"))

    return report


def _build_parser():
    p = argparse.ArgumentParser(prog="phish_detector")
    src = p.add_mutually_exclusive_group(required=True)
    src.add_argument("--eml",     metavar="FILE")
    src.add_argument("--raw",     metavar="TEXT")
    src.add_argument("--stdin",   action="store_true")
    src.add_argument("--gmail",   metavar="EMAIL")
    src.add_argument("--outlook", metavar="EMAIL")
    p.add_argument("--password",  metavar="PASS")
    p.add_argument("--folder",    default="INBOX")
    p.add_argument("--count",     type=int, default=10)
    p.add_argument("--gsb-key",       default=os.getenv("GSB_API_KEY", ""))
    p.add_argument("--phishtank-key", default=os.getenv("PHISHTANK_APP_KEY", ""))
    p.add_argument("--json-out", metavar="DIR", default="")
    return p


def main():
    args = _build_parser().parse_args()
    gsb_key = args.gsb_key
    pt_key  = args.phishtank_key

    if not gsb_key:
        print("[!] No GSB key — Google Safe Browsing checks skipped.")

    if args.eml:
        msg = email_reader.parse_eml_file(args.eml)
        _analyse(msg, gsb_key, pt_key, args.json_out)

    elif args.raw:
        msg = email_reader.parse_raw_text(args.raw)
        _analyse(msg, gsb_key, pt_key, args.json_out)

    elif args.stdin:
        msg = email_reader.parse_raw_text(sys.stdin.read())
        _analyse(msg, gsb_key, pt_key, args.json_out)

    elif args.gmail or args.outlook:
        provider = "gmail" if args.gmail else "outlook"
        username = args.gmail or args.outlook
        messages = email_reader.fetch_from_imap(
            provider=provider, username=username,
            password=args.password, folder=args.folder,
            max_emails=args.count,
        )
        verdicts = {"SAFE": 0, "SUSPICIOUS": 0, "PHISHING": 0}
        for i, msg in enumerate(messages, 1):
            r = _analyse(msg, gsb_key, pt_key, args.json_out)
            verdicts[r.verdict] += 1
        print(f"\nSummary: ✅ {verdicts['SAFE']}  ⚠ {verdicts['SUSPICIOUS']}  ⛔ {verdicts['PHISHING']}")


if __name__ == "__main__":
    main()