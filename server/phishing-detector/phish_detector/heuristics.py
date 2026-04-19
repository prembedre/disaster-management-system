"""
heuristics.py
Rule-based red-flag detection (no API keys needed):
  - Urgency / fear language in body
  - Sender display-name spoofing
  - Reply-To / Return-Path domain mismatch
  - Raw IP-address URLs
  - URL shortener services
  - Excessive number of links
  - Dangerous file attachment extensions
"""
 
import re
import email
from dataclasses import dataclass
from urllib.parse import urlparse
 
 
URGENCY_KEYWORDS = [
    r"urgent",
    r"immediately",
    r"action required",
    r"verify your account",
    r"confirm your identity",
    r"confirm your account",
    r"confirm your email",
    r"confirm your password",
    r"suspended",
    r"limited",
    r"unlock",
    r"click here",
    r"log in now",
    r"sign in now",
    r"password expired",
    r"password reset",
    r"password changed",
    r"unusual activity",
    r"unusual login",
    r"account suspended",
    r"account locked",
    r"account closed",
    r"account terminated",
    r"one.time password",
    r"one.time code",
    r"one.time pin",
    r"security alert",
    r"security notice",
    r"security update",
    r"update your information",
    r"update billing",
    r"update payment",
    r"prize",
    r"winner",
    r"congratulations",
    r"you have won",
    r"free gift",
    r"claim your",
    r"invoice attached",
    r"invoice due",
    r"invoice overdue",
    r"delivery failed",
    r"delivery pending",
    r"delivery attempted",
    # Indian-specific phishing keywords
    r"KYC update",
    r"KYC expired",
    r"KYC verification",
    r"Aadhaar verify",
    r"Aadhaar update",
    r"UPI blocked",
    r"UPI suspended",
    r"PAN card expired",
    r"PAN verification",
    r"IRCTC account",
    r"bank account frozen",
    r"bank account blocked",
    r"net banking blocked",
    r"NEFT failed",
    r"IMPS failed",
    r"transaction failed",
    r"OTP expired",
    r"your SBI account",
    r"your HDFC account",
    r"your ICICI account",
    r"your Paytm account",
    r"your PhonePe account",
]
 
URGENCY_RE = re.compile(
    "|".join(URGENCY_KEYWORDS), re.IGNORECASE
)
 
URL_SHORTENERS = {
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly",
    "buff.ly", "rebrand.ly", "short.io", "is.gd", "cutt.ly",
    "shorturl.at", "tiny.cc", "lnkd.in", "rb.gy",
}
 
DANGEROUS_EXTENSIONS = {
    ".exe", ".bat", ".cmd", ".vbs", ".js", ".jar",
    ".ps1", ".sh", ".msi", ".scr", ".hta",
}
 
IP_URL_RE = re.compile(
    r"https?://(\d{1,3}\.){3}\d{1,3}[/:]"
)
 
 
@dataclass
class HeuristicResult:
    flag: str
    detail: str
    severity: str = "medium"  # low | medium | high
 
 
def check_urgency(text: str) -> list:
    matches = URGENCY_RE.findall(text)
    if matches:
        # Fix: handle tuples from regex groups by joining them
        flat = []
        for m in matches:
            if isinstance(m, tuple):
                flat.append(" ".join(x for x in m if x).strip())
            else:
                flat.append(m.strip())
        unique = list(dict.fromkeys(flat))[:5]
        return [HeuristicResult(
            flag="URGENCY_KEYWORDS",
            detail=f"Found urgency/fear triggers: {', '.join(unique)}",
            severity="medium",
        )]
    return []
 
 
def check_sender_spoofing(msg) -> list:
    flags = []
    from_h  = msg.get("From", "")
    reply_h = msg.get("Reply-To", "")
    rpath_h = msg.get("Return-Path", "")
 
    def _email(h):
        m = re.search(r"[\w.+-]+@[\w.-]+\.\w+", h)
        return m.group(0).lower() if m else ""
 
    def _dom(addr):
        p = addr.split("@")
        return p[1] if len(p) == 2 else ""
 
    from_e  = _email(from_h);  from_d  = _dom(from_e)
    reply_e = _email(reply_h); reply_d = _dom(reply_e)
    rpath_e = _email(rpath_h); rpath_d = _dom(rpath_e)
 
    # Multiple addresses in From header = display-name spoofing
    if len(re.findall(r"[\w.+-]+@[\w.-]+\.\w+", from_h)) >= 2:
        flags.append(HeuristicResult(
            flag="SPOOFED_DISPLAY_NAME",
            detail=f"Multiple addresses in From: {from_h}",
            severity="high",
        ))
 
    # Reply-To domain differs from From domain
    if reply_e and from_d and reply_d != from_d:
        flags.append(HeuristicResult(
            flag="REPLY_TO_MISMATCH",
            detail=f"Reply-To ({reply_e}) differs from From ({from_e})",
            severity="high",
        ))
 
    # Return-Path domain differs from From domain
    if rpath_e and from_d and rpath_d != from_d:
        flags.append(HeuristicResult(
            flag="RETURN_PATH_MISMATCH",
            detail=f"Return-Path ({rpath_e}) differs from From ({from_e})",
            severity="medium",
        ))
 
    return flags
 
 
def check_urls_heuristics(urls: list) -> list:
    flags = []
    ip_urls = [u for u in urls if IP_URL_RE.match(u)]
    short   = []
 
    for u in urls:
        try:
            domain = urlparse(u).netloc.lower().lstrip("www.")
            if domain in URL_SHORTENERS:
                short.append(u)
        except Exception:
            pass
 
    if ip_urls:
        flags.append(HeuristicResult(
            flag="IP_ADDRESS_URL",
            detail=f"Raw IP URLs: {', '.join(ip_urls[:3])}",
            severity="high",
        ))
 
    if short:
        flags.append(HeuristicResult(
            flag="URL_SHORTENER",
            detail=f"Shortened URLs: {', '.join(short[:3])}",
            severity="medium",
        ))
 
    if len(urls) > 10:
        flags.append(HeuristicResult(
            flag="EXCESSIVE_LINKS",
            detail=f"{len(urls)} links found in email",
            severity="low",
        ))
 
    return flags
 
 
def check_attachments(msg) -> list:
    flags = []
    for part in msg.walk():
        fn = part.get_filename()
        if fn:
            ext = "." + fn.rsplit(".", 1)[-1].lower() if "." in fn else ""
            if ext in DANGEROUS_EXTENSIONS:
                flags.append(HeuristicResult(
                    flag="DANGEROUS_ATTACHMENT",
                    detail=f"Suspicious attachment: {fn}",
                    severity="high",
                ))
    return flags
 
 
def run_all(msg, plain_text: str, urls: list) -> list:
    """Run all heuristic checks and return combined flags."""
    r = []
    r += check_urgency(plain_text)
    r += check_sender_spoofing(msg)
    r += check_urls_heuristics(urls)
    r += check_attachments(msg)
    return r
 