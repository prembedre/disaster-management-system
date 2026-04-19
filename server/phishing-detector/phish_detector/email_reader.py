import email
import imaplib
import getpass
import sys
from email import policy
from email.parser import BytesParser, Parser
from typing import Optional

IMAP_SERVERS = {
    "gmail":   ("imap.gmail.com",           993),
    "outlook": ("imap-mail.outlook.com",     993),
    "yahoo":   ("imap.mail.yahoo.com",        993),
}


def parse_raw_text(raw: str):
    """Parse a raw RFC 2822 email string."""
    return Parser(policy=policy.default).parsestr(raw)


def parse_eml_file(path: str):
    """Parse a .eml file from disk."""
    with open(path, "rb") as f:
        return BytesParser(policy=policy.default).parse(f)


def fetch_from_imap(
    provider: str,
    username: str,
    password: Optional[str] = None,
    folder: str = "INBOX",
    max_emails: int = 10,
) -> list:
    """
    Connect to Gmail or Outlook and fetch recent emails.
    For Gmail: use an App Password, not your normal password.
    """
    if provider not in IMAP_SERVERS:
        raise ValueError(f"Unknown provider: {provider}")

    host, port = IMAP_SERVERS[provider]
    if password is None:
        password = getpass.getpass(f"App-Password for {username}: ")

    print(f"[*] Connecting to {host}:{port}…")
    mail = imaplib.IMAP4_SSL(host, port)

    try:
        mail.login(username, password)
    except imaplib.IMAP4.error as exc:
        sys.exit(f"[!] Login failed: {exc}")

    mail.select(folder)
    _, data = mail.search(None, "ALL")
    ids = data[0].split()
    recent = ids[-max_emails:] if len(ids) >= max_emails else ids

    messages = []
    for uid in reversed(recent):
        _, msg_data = mail.fetch(uid, "(RFC822)")
        msg = BytesParser(policy=policy.default).parsebytes(msg_data[0][1])
        messages.append(msg)

    mail.logout()
    print(f"[+] Fetched {len(messages)} email(s).\n")
    return messages


def get_text_parts(msg) -> tuple:
    """Extract (plain_text, html_text) from a parsed message."""
    plain, html = "", ""

    if msg.is_multipart():
        for part in msg.walk():
            ct = part.get_content_type()
            charset = part.get_content_charset() or "utf-8"
            try:
                if ct == "text/plain":
                    plain += part.get_payload(decode=True).decode(charset, errors="replace")
                elif ct == "text/html":
                    html  += part.get_payload(decode=True).decode(charset, errors="replace")
            except:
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

    return plain, html