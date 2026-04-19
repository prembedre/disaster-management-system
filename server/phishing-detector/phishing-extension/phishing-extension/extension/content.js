// content.js
// Injected into Gmail pages. Watches for email opens,
// extracts email content, sends to local Flask API,
// and injects a ✅ / ❌ badge directly into the Gmail UI.

const API_URL = "http://localhost:5000";
let lastEmailSubject = "";
let scanTimeout = null;

// ─── Watch for Gmail navigation (emails open via pushState) ──────────────────
const observer = new MutationObserver(() => {
  const emailBody = document.querySelector(".a3s.aiL");
  if (!emailBody) return;

  const subjectEl = document.querySelector("h2.hP");
  const subject   = subjectEl ? subjectEl.innerText.trim() : "";

  // Only scan if a new email opened
  if (subject === lastEmailSubject) return;
  lastEmailSubject = subject;

  // Debounce — wait for email to fully render
  clearTimeout(scanTimeout);
  scanTimeout = setTimeout(() => scanCurrentEmail(), 800);
});

observer.observe(document.body, { childList: true, subtree: true });


// ─── Extract email data from Gmail DOM ───────────────────────────────────────
function extractEmailData() {
  const subjectEl    = document.querySelector("h2.hP");
  const senderEl     = document.querySelector(".gD");
  const bodyEl       = document.querySelector(".a3s.aiL");
  const replyToEl    = document.querySelector("[data-tooltip='Reply-To']");

  return {
    subject:     subjectEl  ? subjectEl.innerText.trim()          : "",
    sender:      senderEl   ? (senderEl.getAttribute("email") || senderEl.innerText) : "",
    body:        bodyEl     ? bodyEl.innerHTML                    : "",
    reply_to:    replyToEl  ? replyToEl.innerText.trim()          : "",
    return_path: "",
  };
}


// ─── Inject the scanning badge into Gmail toolbar ────────────────────────────
function injectBadge(state, data) {
  // Remove existing badge
  const existing = document.getElementById("phish-badge");
  if (existing) existing.remove();

  // Find Gmail's action toolbar (where Reply, Forward buttons are)
  const toolbar = document.querySelector(".G-atb") ||
                  document.querySelector(".ade") ||
                  document.querySelector("h2.hP")?.parentElement?.parentElement;

  if (!toolbar) return;

  const badge = document.createElement("div");
  badge.id = "phish-badge";

  if (state === "scanning") {
    badge.className = "phish-badge phish-scanning";
    badge.innerHTML = `<span class="phish-spinner"></span><span>Scanning…</span>`;
  }
  else if (state === "safe") {
    badge.className = "phish-badge phish-safe";
    badge.innerHTML = `
      <span class="phish-icon">✓</span>
      <div class="phish-text">
        <span class="phish-label">SAFE</span>
        <span class="phish-score">${data.score}/100</span>
      </div>`;
  }
  else if (state === "suspicious") {
    badge.className = "phish-badge phish-suspicious";
    badge.innerHTML = `
      <span class="phish-icon">⚠</span>
      <div class="phish-text">
        <span class="phish-label">SUSPICIOUS</span>
        <span class="phish-score">${data.score}/100</span>
      </div>`;
    badge.title = data.heuristics?.map(h => h.flag).join(", ") || "";
  }
  else if (state === "phishing") {
    badge.className = "phish-badge phish-danger";
    badge.innerHTML = `
      <span class="phish-icon">✕</span>
      <div class="phish-text">
        <span class="phish-label">PHISHING</span>
        <span class="phish-score">${data.score}/100</span>
      </div>`;
    badge.title = data.heuristics?.map(h => `${h.flag}: ${h.detail}`).join("\n") || "";
  }
  else if (state === "offline") {
    badge.className = "phish-badge phish-offline";
    badge.innerHTML = `<span class="phish-icon">!</span><span class="phish-label">Server offline</span>`;
    badge.title = "Start server: python server.py";
  }

  // Insert badge next to the subject
  const subjectEl = document.querySelector("h2.hP");
  if (subjectEl && subjectEl.parentElement) {
    subjectEl.parentElement.style.display = "flex";
    subjectEl.parentElement.style.alignItems = "center";
    subjectEl.parentElement.style.gap = "10px";
    subjectEl.parentElement.appendChild(badge);
  } else {
    toolbar.prepend(badge);
  }
}


// ─── Main scan function ───────────────────────────────────────────────────────
async function scanCurrentEmail() {
  const emailData = extractEmailData();
  if (!emailData.subject && !emailData.body) return;

  // Show scanning state
  injectBadge("scanning", {});

  try {
    // Check server is alive first
    const health = await fetch(`${API_URL}/health`, { method: "GET" });
    if (!health.ok) throw new Error("Server not responding");

    // Send email to API
    const response = await fetch(`${API_URL}/analyse`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(emailData),
    });

    if (!response.ok) throw new Error("API error");

    const result = await response.json();

    // Show verdict badge
    if (result.verdict === "PHISHING") {
      injectBadge("phishing", result);
    } else if (result.verdict === "SUSPICIOUS") {
      injectBadge("suspicious", result);
    } else {
      injectBadge("safe", result);
    }

    // Store last result for popup
    chrome.storage.local.set({ lastScan: result });

  } catch (err) {
    injectBadge("offline", {});
    console.warn("[Phishing Detector] Server offline:", err.message);
  }
}
