"""
server.py
Flask API that wraps the phishing detector.
The Chrome extension sends email content here and gets back a verdict.

Run this before using the extension:
    python server.py

Then load the Chrome extension — it connects to http://localhost:5000
"""

import os
import sys
import json

# Add the phishing-detector folder to the path
# Adjust this path to where YOUR phishing-detector folder is
DETECTOR_PATH = r"D:\phishing-detector"
sys.path.insert(0, DETECTOR_PATH)

from flask import Flask, request, jsonify
from flask_cors import CORS
from email.parser import Parser
from email import policy

from phish_detector import url_extractor, url_checker, heuristics, reporter

app = Flask(__name__)
CORS(app)  # Allow Chrome extension to call this API

# Your Google Safe Browsing API key
GSB_API_KEY = os.getenv("GSB_API_KEY", "")


def analyse_raw_email(raw_text: str) -> dict:
    """Parse and analyse a raw email string. Returns verdict dict."""
    try:
        msg = Parser(policy=policy.default).parsestr(raw_text)
    except Exception as e:
        return {"error": f"Could not parse email: {e}"}

    # Extract body parts
    plain, html = "", ""
    if msg.is_multipart():
        for part in msg.walk():
            ct = msg.get_content_type()
            charset = part.get_content_charset() or "utf-8"
            try:
                if ct == "text/plain":
                    plain += part.get_payload(decode=True).decode(charset, errors="replace")
                elif ct == "text/html":
                    html  += part.get_payload(decode=True).decode(charset, errors="replace")
            except Exception:
                pass
    else:
        charset = msg.get_content_charset() or "utf-8"
        body = msg.get_payload(decode=True)
        if body:
            decoded = body.decode(charset, errors="replace")
            if msg.get_content_type() == "text/html":
                html = decoded
            else:
                plain = decoded

    # Extract URLs
    urls = url_extractor.extract_urls(plain, html)
    url_strings = [u.url for u in urls]

    # Check blocklists
    url_results = {}
    if url_strings:
        url_results = url_checker.check_urls(
            url_strings,
            gsb_api_key=GSB_API_KEY,
            phishtank_app_key="",
            use_urlhaus=True,
        )

    # Run heuristics
    flags = heuristics.run_all(msg, plain, url_strings)

    # Build report
    report = reporter.build_report(msg, urls, url_results, flags)

    # Return structured result
    return {
        "subject":  report.subject,
        "sender":   report.sender,
        "score":    report.score,
        "verdict":  report.verdict,
        "urls": [
            {
                "url":       u.url,
                "mismatch":  u.mismatch,
                "malicious": url_results.get(u.url).is_malicious if url_results.get(u.url) else False,
                "sources":   url_results.get(u.url).sources if url_results.get(u.url) else [],
            }
            for u in urls
        ],
        "heuristics": [
            {"flag": h.flag, "detail": h.detail, "severity": h.severity}
            for h in flags
        ],
    }


def analyse_email_parts(subject: str, sender: str, body: str, reply_to: str = "", return_path: str = "") -> dict:
    """
    Analyse email from individual parts (used by Chrome extension
    which extracts parts from Gmail DOM).
    """
    # Build a minimal RFC 2822 email string from parts
    raw = f"Subject: {subject}\nFrom: {sender}\n"
    if reply_to:
        raw += f"Reply-To: {reply_to}\n"
    if return_path:
        raw += f"Return-Path: {return_path}\n"
    raw += f"Content-Type: text/html; charset=UTF-8\n\n{body}"

    return analyse_raw_email(raw)


# ─── API Routes ───────────────────────────────────────────────────────────────

@app.route("/health", methods=["GET"])
def health():
    """Health check — extension uses this to verify server is running."""
    return jsonify({"status": "ok", "gsb_enabled": bool(GSB_API_KEY)})


@app.route("/analyse", methods=["POST"])
def analyse():
    """
    Main endpoint. Accepts JSON with email parts from the Chrome extension.
    Body: { subject, sender, body, reply_to, return_path }
    Returns: { verdict, score, heuristics, urls }
    """
    data = request.get_json()
    if not data:
        return jsonify({"error": "No JSON body"}), 400

    subject     = data.get("subject", "")
    sender      = data.get("sender", "")
    body        = data.get("body", "")
    reply_to    = data.get("reply_to", "")
    return_path = data.get("return_path", "")

    result = analyse_email_parts(subject, sender, body, reply_to, return_path)
    return jsonify(result)


@app.route("/analyse-raw", methods=["POST"])
def analyse_raw():
    """
    Alternative endpoint — accepts a full raw email string.
    Body: { raw: "From: ... Subject: ..." }
    """
    data = request.get_json()
    if not data or "raw" not in data:
        return jsonify({"error": "Missing 'raw' field"}), 400

    result = analyse_raw_email(data["raw"])
    return jsonify(result)


if __name__ == "__main__":
    if not GSB_API_KEY:
        print("[!] GSB_API_KEY not set — Google Safe Browsing checks will be skipped.")
        print("    Set it with: set GSB_API_KEY=AIzaSy...")
    print("[*] Phishing Detector API running at http://localhost:5000")
    print("[*] Keep this terminal open while using the Chrome extension.")
    app.run(host="127.0.0.1", port=5000, debug=False)
