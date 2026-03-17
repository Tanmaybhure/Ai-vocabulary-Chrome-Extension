let selectedWord = "";
let searchBtn    = null;
let isEnabled    = false;

/* ── Bootstrap: read persisted toggle state ── */
chrome.storage.local.get("brainchainEnabled", (data) => {
  isEnabled = data.brainchainEnabled || false;
});

/* ── Listen for toggle messages from popup ── */
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "BRAINCHAIN_TOGGLE") {
    isEnabled = message.enabled;
    if (!isEnabled) {
      removeSearchButton();
      removePopup();
    }
  }
});

/* ── Detect text selection ── */
document.addEventListener("mouseup", (e) => {
  if (!isEnabled) return;

  if (
    e.target.classList.contains("meaning-search-btn") ||
    e.target.closest?.(".meaning-popup")
  ) return;

  const selection = window.getSelection();
  const text = selection?.toString().trim();

  if (text && text.split(" ").length === 1) {
    selectedWord = text;
    showSearchButton(selection);
  } else {
    removeSearchButton();
  }
});

/* Hide search button when user clicks elsewhere */
document.addEventListener("mousedown", (e) => {
  if (
    e.target !== searchBtn &&
    !e.target.closest?.(".meaning-popup")
  ) {
    removeSearchButton();
  }
});

/* ── Create floating 🔍 button ── */
function showSearchButton(selection) {
  removeSearchButton();

  const range = selection.getRangeAt(0);
  const rect  = range.getBoundingClientRect();

  searchBtn = document.createElement("div");
  searchBtn.className   = "meaning-search-btn";
  searchBtn.textContent = "🔍";
  searchBtn.title       = `Look up "${selectedWord}"`;

  searchBtn.style.top  = rect.top  + window.scrollY - 40 + "px";
  searchBtn.style.left = rect.left + window.scrollX + "px";

  searchBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    removeSearchButton();
    fetchMeaning(selectedWord);
  });

  document.body.appendChild(searchBtn);
}

/* ── Remove floating button ── */
function removeSearchButton() {
  if (searchBtn) {
    searchBtn.remove();
    searchBtn = null;
  }
}

/* ── Ask background.js to fetch meaning ── */
function fetchMeaning(word) {
  showPopup({ word, loading: true });

  chrome.runtime.sendMessage({ type: "FETCH_MEANING", word }, (response) => {
    if (chrome.runtime.lastError) {
      showPopup({ word, loading: false, error: "Extension error: " + chrome.runtime.lastError.message });
      return;
    }

    if (response?.success) {
      showPopup({ word, ...response.data, loading: false });
    } else {
      showPopup({ word, loading: false, error: response?.error || "Could not reach the server." });
    }
  });
}

/* ── Render popup ── */
function showPopup(data) {
  removePopup();

  const popup = document.createElement("div");
  popup.className = "meaning-popup";

  let bodyHtml = "";

  if (data.loading) {
    bodyHtml = `<div class="popup-loading">Fetching meaning…</div>`;

  } else if (data.error) {
    bodyHtml = `<div class="popup-error">${data.error}</div>`;

  } else {
    const meaning  = data.meaning  || "—";
    const example  = data.Example  || "";                                      // ← new
    const synonyms = Array.isArray(data.synonyms) ? data.synonyms : [];
    const antonyms = Array.isArray(data.antonyms) ? data.antonyms : [];        // ← new

    bodyHtml = `
      <div class="popup-content">
        <p><b>Meaning:</b> ${meaning}</p>
        ${example  ? `<p><b>Example:</b> ${example}</p>` : ""}
        ${synonyms.length ? `<p><b>Synonyms:</b> ${synonyms.join(", ")}</p>` : ""}
        ${antonyms.length ? `<p><b>Antonyms:</b> ${antonyms.join(", ")}</p>` : ""}
      </div>
    `;
  }

  popup.innerHTML = `
    <div class="popup-header">
      <span class="popup-word">${data.word}</span>
      <span class="popup-close" title="Close">✖</span>
    </div>
    ${bodyHtml}
  `;

  document.body.appendChild(popup);
  popup.querySelector(".popup-close").addEventListener("click", removePopup);
}

/* ── Remove existing popup ── */
function removePopup() {
  document.querySelector(".meaning-popup")?.remove();
}