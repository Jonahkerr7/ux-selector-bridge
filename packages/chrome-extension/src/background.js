// Service worker for UX Selector Bridge
// Relay messages between content script and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'ELEMENT_CAPTURED') {
    // Forward to any popup that might be listening
    // The popup handles this via its own onMessage listener
    console.log('[UX Bridge BG] Element captured:', message.payload?.element?.selector);
  }
  return false;
});
