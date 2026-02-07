const BRIDGE_URL = 'http://127.0.0.1:9800';
const statusEl = document.getElementById('status');
const selectBtn = document.getElementById('selectBtn');
const lastSelectionEl = document.getElementById('lastSelection');

let isSelecting = false;

// Check bridge health
async function checkBridge() {
  try {
    const res = await fetch(`${BRIDGE_URL}/health`);
    const data = await res.json();
    statusEl.textContent = `Bridge connected (${data.clients} VS Code client${data.clients !== 1 ? 's' : ''})`;
    statusEl.className = 'status connected';
    selectBtn.disabled = false;
    return true;
  } catch {
    statusEl.textContent = 'Bridge not running — start it first';
    statusEl.className = 'status disconnected';
    selectBtn.disabled = true;
    return false;
  }
}

selectBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;

  // Check if URL is localhost
  const url = tab.url || '';
  if (!url.match(/^https?:\/\/(localhost|127\.0\.0\.1)/)) {
    statusEl.textContent = 'Only works on localhost pages';
    statusEl.className = 'status disconnected';
    return;
  }

  isSelecting = !isSelecting;
  selectBtn.textContent = isSelecting ? 'Cancel Selection' : 'Select Element';
  selectBtn.className = isSelecting ? 'active' : '';

  if (isSelecting) {
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['src/content.js']
    });
  } else {
    // Send cancel message
    chrome.tabs.sendMessage(tab.id, { action: 'CANCEL_SELECT' });
  }
});

// Listen for selection results from content script
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === 'ELEMENT_CAPTURED') {
    isSelecting = false;
    selectBtn.textContent = 'Select Element';
    selectBtn.className = '';

    lastSelectionEl.style.display = 'block';
    lastSelectionEl.textContent = `<${msg.payload.element.tag.toLowerCase()}> "${msg.payload.element.text?.slice(0, 30)}" — ${msg.payload.element.selector}`;

    checkBridge();
  }
});

checkBridge();
setInterval(checkBridge, 5000);
