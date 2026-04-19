// popup.js — controls the extension popup UI

const API_URL = "http://localhost:5000";

// ─── Check server health ──────────────────────────────────────────────────────
async function checkServer() {
  try {
    const r = await fetch(`${API_URL}/health`, { method: "GET" });
    const d = await r.json();
    document.getElementById("status-dot").className  = "dot dot-green";
    document.getElementById("status-text").textContent =
      `Server online${d.gsb_enabled ? " · GSB enabled" : " · GSB off"}`;
    return true;
  } catch {
    document.getElementById("status-dot").className  = "dot dot-red";
    document.getElementById("status-text").textContent = "Server offline — run: python server.py";
    return false;
  }
}


// ─── Render verdict in popup ──────────────────────────────────────────────────
function renderResult(result) {
  const card    = document.getElementById("verdict-card");
  const icon    = document.getElementById("verdict-icon");
  const label   = document.getElementById("verdict-label");
  const subject = document.getElementById("verdict-subject");
  const fill    = document.getElementById("score-fill");
  const score   = document.getElementById("score-text");
  const empty   = document.getElementById("empty-state");
  const flagSec = document.getElementById("flags-section");
  const flagList= document.getElementById("flag-list");

  empty.style.display = "none";
  subject.textContent = result.subject || "(no subject)";
  score.textContent   = `${result.score}/100`;
  fill.style.width    = `${result.score}%`;

  // Verdict styling
  card.className = "verdict-card";
  if (result.verdict === "PHISHING") {
    card.classList.add("danger");
    icon.textContent  = "✕";
    label.textContent = "PHISHING";
  } else if (result.verdict === "SUSPICIOUS") {
    card.classList.add("susp");
    icon.textContent  = "⚠";
    label.textContent = "SUSPICIOUS";
  } else {
    card.classList.add("safe");
    icon.textContent  = "✓";
    label.textContent = "SAFE";
  }

  // Heuristic flags
  flagList.innerHTML = "";
  if (result.heuristics && result.heuristics.length > 0) {
    flagSec.style.display = "block";
    result.heuristics.forEach(h => {
      const item = document.createElement("div");
      item.className = "flag-item";
      item.innerHTML = `
        <span class="flag-sev sev-${h.severity}">${h.severity.toUpperCase()}</span>
        <div class="flag-text">
          <div class="flag-name">${h.flag}</div>
          ${h.detail}
        </div>`;
      flagList.appendChild(item);
    });
  } else {
    flagSec.style.display = "none";
  }
}


// ─── Rescan button ────────────────────────────────────────────────────────────
document.getElementById("rescan-btn").addEventListener("click", async () => {
  const online = await checkServer();
  if (!online) return;

  // Tell content script to rescan
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.url.includes("mail.google.com")) {
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        // Reset last subject to force rescan
        window._lastPhishSubject = "";
        document.dispatchEvent(new CustomEvent("phish-rescan"));
      }
    });
  }
});


// ─── Init ─────────────────────────────────────────────────────────────────────
(async () => {
  await checkServer();

  // Load last scan result from storage
  chrome.storage.local.get("lastScan", ({ lastScan }) => {
    if (lastScan) {
      renderResult(lastScan);
    }
  });
})();
