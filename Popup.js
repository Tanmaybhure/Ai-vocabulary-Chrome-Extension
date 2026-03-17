const toggleSwitch = document.getElementById("toggleSwitch");
const statusText   = document.getElementById("statusText");
const apiUrlInput  = document.getElementById("apiUrl");
// const saveBtn      = document.getElementById("saveBtn");
// const savedMsg     = document.getElementById("savedMsg");

/* Load saved state on popup open */
chrome.storage.local.get(["brainchainEnabled", "brainchainApiUrl"], (data) => {
  const enabled = data.brainchainEnabled || false;
  const apiUrl  = data.brainchainApiUrl  || "http://localhost:8000";

  toggleSwitch.checked = enabled;
  statusText.textContent = enabled ? "On — highlight a word!" : "Off";
  //apiUrlInput.value = apiUrl;
});


/* Toggle switch changed */
toggleSwitch.addEventListener("change", () => {
  const enabled = toggleSwitch.checked;
  statusText.textContent = enabled ? "On — highlight a word!" : "Off";

  chrome.storage.local.set({ brainchainEnabled: enabled });

  /* Notify the active tab's content script */
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]?.id) {
      chrome.tabs.sendMessage(tabs[0].id, {
        type: "BRAINCHAIN_TOGGLE",
        enabled,
      }).catch(() => {
        /* Content script not yet injected on this tab — safe to ignore */
      });
    }
  });
});


// /* Save API URL */
// saveBtn.addEventListener("click", () => {
//   const url = apiUrlInput.value.trim().replace(/\/$/, ""); // strip trailing slash
//   if (!url) return;

//   chrome.storage.local.set({ brainchainApiUrl: url }, () => {
//     savedMsg.textContent = "✔ Saved!";
//     setTimeout(() => (savedMsg.textContent = ""), 2000);
//   });
// });