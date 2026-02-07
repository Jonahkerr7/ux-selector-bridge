(function() {
  // Prevent double-injection
  if (window.__uxBridgeActive) return;
  window.__uxBridgeActive = true;

  const BRIDGE_URL = 'http://127.0.0.1:9800';

  // --- Persistent Floating Panel ---
  const panel = document.createElement('div');
  panel.id = '__ux-bridge-panel';
  Object.assign(panel.style, {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    width: '320px',
    background: '#1a1a2e',
    color: '#e0e0e0',
    borderRadius: '10px',
    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
    zIndex: '2147483647',
    fontFamily: '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif',
    fontSize: '12px',
    overflow: 'hidden',
    border: '1px solid rgba(255,255,255,0.08)',
    userSelect: 'none',
  });

  // Panel header (draggable)
  const header = document.createElement('div');
  Object.assign(header.style, {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 12px',
    background: 'linear-gradient(135deg, #1976d2, #1565c0)',
    cursor: 'grab',
    borderBottom: '1px solid rgba(255,255,255,0.1)',
  });

  const titleArea = document.createElement('div');
  titleArea.style.display = 'flex';
  titleArea.style.alignItems = 'center';
  titleArea.style.gap = '6px';

  const dot = document.createElement('div');
  Object.assign(dot.style, {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    background: '#4caf50',
    boxShadow: '0 0 4px #4caf50',
  });

  const title = document.createElement('span');
  title.textContent = 'UX Bridge';
  Object.assign(title.style, {
    fontWeight: '600',
    fontSize: '12px',
    color: 'white',
    letterSpacing: '0.3px',
  });

  titleArea.appendChild(dot);
  titleArea.appendChild(title);

  const headerButtons = document.createElement('div');
  headerButtons.style.display = 'flex';
  headerButtons.style.gap = '4px';

  const minimizeBtn = document.createElement('button');
  minimizeBtn.textContent = '\u2013';
  Object.assign(minimizeBtn.style, {
    background: 'rgba(255,255,255,0.15)',
    border: 'none',
    color: 'white',
    width: '20px',
    height: '20px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px',
    lineHeight: '1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  });

  const closeBtn = document.createElement('button');
  closeBtn.textContent = '\u00d7';
  Object.assign(closeBtn.style, {
    background: 'rgba(255,255,255,0.15)',
    border: 'none',
    color: 'white',
    width: '20px',
    height: '20px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
    lineHeight: '1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  });

  headerButtons.appendChild(minimizeBtn);
  headerButtons.appendChild(closeBtn);
  header.appendChild(titleArea);
  header.appendChild(headerButtons);

  // Panel body
  const body = document.createElement('div');
  body.id = '__ux-bridge-body';
  Object.assign(body.style, {
    padding: '12px',
    maxHeight: '300px',
    overflowY: 'auto',
  });

  // Status / no-selection state
  const statusEl = document.createElement('div');
  Object.assign(statusEl.style, {
    textAlign: 'center',
    padding: '16px 8px',
    color: '#888',
  });
  statusEl.innerHTML = '<div style="font-size:20px;margin-bottom:8px;">&#8982;</div>' +
    '<div style="font-size:12px;">Click <b>Select Element</b> below, then click any element on the page</div>';
  body.appendChild(statusEl);

  // Selection display (hidden initially)
  const selectionDisplay = document.createElement('div');
  selectionDisplay.id = '__ux-bridge-selection';
  selectionDisplay.style.display = 'none';
  body.appendChild(selectionDisplay);

  // Action buttons row
  const actions = document.createElement('div');
  Object.assign(actions.style, {
    display: 'flex',
    gap: '6px',
    padding: '8px 12px',
    borderTop: '1px solid rgba(255,255,255,0.08)',
  });

  const selectBtn = document.createElement('button');
  selectBtn.textContent = 'Select Element';
  Object.assign(selectBtn.style, {
    flex: '1',
    padding: '6px 12px',
    background: '#1976d2',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '11px',
    fontWeight: '600',
    letterSpacing: '0.3px',
  });

  const clearBtn = document.createElement('button');
  clearBtn.textContent = 'Clear';
  Object.assign(clearBtn.style, {
    padding: '6px 12px',
    background: 'rgba(255,255,255,0.08)',
    color: '#aaa',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '11px',
    fontWeight: '500',
  });

  actions.appendChild(selectBtn);
  actions.appendChild(clearBtn);

  panel.appendChild(header);
  panel.appendChild(body);
  panel.appendChild(actions);
  document.body.appendChild(panel);

  // --- Dragging ---
  let isDragging = false;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let panelMinimized = false;

  header.addEventListener('mousedown', (e) => {
    if (e.target === minimizeBtn || e.target === closeBtn) return;
    isDragging = true;
    dragOffsetX = e.clientX - panel.getBoundingClientRect().left;
    dragOffsetY = e.clientY - panel.getBoundingClientRect().top;
    header.style.cursor = 'grabbing';
    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const x = e.clientX - dragOffsetX;
    const y = e.clientY - dragOffsetY;
    panel.style.left = x + 'px';
    panel.style.top = y + 'px';
    panel.style.right = 'auto';
    panel.style.bottom = 'auto';
  });

  document.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      header.style.cursor = 'grab';
    }
  });

  // --- Minimize / Close ---
  minimizeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    panelMinimized = !panelMinimized;
    body.style.display = panelMinimized ? 'none' : 'block';
    actions.style.display = panelMinimized ? 'none' : 'flex';
    minimizeBtn.textContent = panelMinimized ? '+' : '\u2013';
  });

  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    cleanup();
  });

  // --- Highlight overlay (used during selection mode) ---
  const overlay = document.createElement('div');
  overlay.id = '__ux-bridge-overlay';
  Object.assign(overlay.style, {
    position: 'fixed',
    pointerEvents: 'none',
    border: '2px solid #1976d2',
    backgroundColor: 'rgba(25, 118, 210, 0.1)',
    zIndex: '2147483646',
    transition: 'all 0.1s ease',
    display: 'none',
    borderRadius: '2px',
  });
  document.body.appendChild(overlay);

  const hoverLabel = document.createElement('div');
  Object.assign(hoverLabel.style, {
    position: 'fixed',
    zIndex: '2147483646',
    background: '#1976d2',
    color: 'white',
    padding: '2px 8px',
    fontSize: '11px',
    fontFamily: 'monospace',
    borderRadius: '0 0 4px 4px',
    pointerEvents: 'none',
    display: 'none',
    whiteSpace: 'nowrap',
  });
  document.body.appendChild(hoverLabel);

  // --- State ---
  let hoveredEl = null;
  let isSelecting = false;
  let selectionCount = 0;

  // --- Element info helpers ---
  function getSelector(el) {
    if (el.id) return `#${el.id}`;
    let selector = el.tagName.toLowerCase();
    if (el.className && typeof el.className === 'string') {
      const classes = el.className.trim().split(/\s+/).filter(c => !c.startsWith('__ux-bridge'));
      if (classes.length) selector += '.' + classes.join('.');
    }
    const parent = el.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(c => c.tagName === el.tagName);
      if (siblings.length > 1) {
        const index = siblings.indexOf(el) + 1;
        selector += `:nth-of-type(${index})`;
      }
    }
    return selector;
  }

  function getFullSelector(el) {
    const parts = [];
    let current = el;
    while (current && current !== document.body && current !== document.documentElement) {
      parts.unshift(getSelector(current));
      current = current.parentElement;
    }
    return parts.join(' > ');
  }

  function getDomPath(el) {
    const path = [];
    let current = el;
    while (current) {
      path.unshift(current.tagName || current.nodeName);
      current = current.parentElement;
    }
    return path;
  }

  function getAttributes(el) {
    const attrs = {};
    for (const attr of el.attributes) {
      if (!attr.name.startsWith('__ux-bridge')) {
        attrs[attr.name] = attr.value;
      }
    }
    return attrs;
  }

  function detectFramework() {
    const hints = { frameworkGuess: 'unknown', devServer: 'unknown' };
    const rootEl = document.getElementById('root') || document.getElementById('__next');
    if (rootEl) {
      const keys = Object.keys(rootEl);
      if (keys.some(k => k.startsWith('__reactFiber') || k.startsWith('_reactRoot'))) {
        hints.frameworkGuess = 'react';
      }
    }
    if (document.getElementById('__next')) hints.devServer = 'next';
    const scripts = document.querySelectorAll('script[type="module"]');
    for (const s of scripts) {
      if (s.src && s.src.includes('/@vite/client')) {
        hints.devServer = 'vite';
        break;
      }
    }
    if (document.querySelector('[data-v-]') || document.getElementById('app')?.__vue_app__) {
      hints.frameworkGuess = 'vue';
    }
    return hints;
  }

  function captureStyles(el) {
    const cs = window.getComputedStyle(el);
    return {
      computed: {
        color: cs.color,
        backgroundColor: cs.backgroundColor,
        fontSize: cs.fontSize,
        fontFamily: cs.fontFamily,
        fontWeight: cs.fontWeight,
        padding: cs.padding,
        margin: cs.margin,
        border: cs.border,
        borderRadius: cs.borderRadius,
        display: cs.display,
        position: cs.position,
        width: cs.width,
        height: cs.height,
        lineHeight: cs.lineHeight,
        textAlign: cs.textAlign,
        opacity: cs.opacity,
      }
    };
  }

  // --- Selection mode handlers ---
  function onMouseMove(e) {
    const target = e.target;
    if (target.closest('#__ux-bridge-panel')) return;
    if (target === overlay || target === hoverLabel) return;

    hoveredEl = target;
    const rect = target.getBoundingClientRect();

    overlay.style.display = 'block';
    overlay.style.left = rect.left + 'px';
    overlay.style.top = rect.top + 'px';
    overlay.style.width = rect.width + 'px';
    overlay.style.height = rect.height + 'px';

    hoverLabel.style.display = 'block';
    hoverLabel.style.left = rect.left + 'px';
    hoverLabel.style.top = Math.max(0, rect.top - 20) + 'px';
    hoverLabel.textContent = `${target.tagName.toLowerCase()}${target.id ? '#' + target.id : ''}${target.className && typeof target.className === 'string' ? '.' + target.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`;
  }

  async function onClick(e) {
    // Ignore clicks on the panel itself
    if (e.target.closest('#__ux-bridge-panel')) return;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    const el = hoveredEl || e.target;
    if (!el || el === overlay || el === hoverLabel) return;

    const rect = el.getBoundingClientRect();
    const payload = {
      type: 'ELEMENT_SELECTED',
      timestamp: Date.now(),
      correlationId: crypto.randomUUID(),
      page: {
        url: window.location.href,
        title: document.title,
        viewport: { w: window.innerWidth, h: window.innerHeight },
        devicePixelRatio: window.devicePixelRatio,
      },
      element: {
        selector: getFullSelector(el),
        tag: el.tagName,
        id: el.id || '',
        classList: Array.from(el.classList).filter(c => !c.startsWith('__ux-bridge')),
        text: (el.textContent || '').trim().slice(0, 200),
        attributes: getAttributes(el),
        domPath: getDomPath(el),
        boundingBox: { x: rect.x, y: rect.y, w: rect.width, h: rect.height },
      },
      styles: captureStyles(el),
      hints: detectFramework(),
    };

    // Send to bridge
    try {
      await fetch(`${BRIDGE_URL}/event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      console.log('[UX Bridge] Element sent to bridge:', payload.element.selector);
    } catch (err) {
      console.error('[UX Bridge] Failed to send to bridge:', err);
    }

    // Notify popup
    try {
      chrome.runtime.sendMessage({ action: 'ELEMENT_CAPTURED', payload });
    } catch {}

    // Update panel with selection info (stay in selection mode)
    selectionCount++;
    showSelection(payload);
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      stopSelecting();
    }
  }

  // --- Selection mode controls ---
  function startSelecting() {
    if (isSelecting) return;
    isSelecting = true;
    document.body.style.cursor = 'crosshair';
    document.addEventListener('mousemove', onMouseMove, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKeyDown, true);
    selectBtn.textContent = 'Cancel';
    selectBtn.style.background = '#e65100';
    dot.style.background = '#ff9800';
    dot.style.boxShadow = '0 0 4px #ff9800';
  }

  function stopSelecting() {
    if (!isSelecting) return;
    isSelecting = false;
    document.body.style.cursor = '';
    document.removeEventListener('mousemove', onMouseMove, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('keydown', onKeyDown, true);
    overlay.style.display = 'none';
    hoverLabel.style.display = 'none';
    selectBtn.textContent = selectionCount > 0 ? 'New Selection' : 'Select Element';
    selectBtn.style.background = '#1976d2';
    dot.style.background = '#4caf50';
    dot.style.boxShadow = '0 0 4px #4caf50';
  }

  // --- Show selection in panel ---
  function showSelection(payload) {
    const el = payload.element;
    const styles = payload.styles?.computed || {};
    const textPreview = el.text ? el.text.slice(0, 80) : '(empty)';

    selectionDisplay.style.display = 'block';
    statusEl.style.display = 'none';

    selectionDisplay.innerHTML = `
      <div style="margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;">
        <span style="background:#1976d2;color:white;padding:2px 8px;border-radius:4px;font-size:11px;font-weight:600;font-family:monospace;">&lt;${el.tag}&gt;</span>
        <span style="color:#666;font-size:10px;">#${selectionCount}</span>
      </div>
      ${el.id ? `<div style="margin-bottom:4px;"><span style="color:#888;font-size:10px;">ID</span> <span style="color:#64b5f6;font-family:monospace;font-size:11px;">#${el.id}</span></div>` : ''}
      <div style="margin-bottom:4px;"><span style="color:#888;font-size:10px;">Text</span> <span style="color:#e0e0e0;font-size:11px;">"${textPreview}"</span></div>
      <div style="margin-bottom:4px;word-break:break-all;"><span style="color:#888;font-size:10px;">Selector</span><br><span style="color:#a5d6a7;font-family:monospace;font-size:10px;line-height:1.4;">${el.selector}</span></div>
      <div style="margin-bottom:4px;"><span style="color:#888;font-size:10px;">Size</span> <span style="color:#e0e0e0;font-family:monospace;font-size:11px;">${Math.round(el.boundingBox.w)}×${Math.round(el.boundingBox.h)}</span></div>
      ${styles.fontSize ? `<div style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.06);"><span style="color:#888;font-size:10px;">Styles</span><br><span style="color:#ce93d8;font-family:monospace;font-size:10px;">${styles.fontSize} / ${styles.fontWeight} / ${styles.color}</span></div>` : ''}
      <div style="margin-top:4px;color:#666;font-size:10px;">Page: ${payload.page.url}</div>
    `;
  }

  // --- Clear selection ---
  function clearSelection() {
    selectionDisplay.style.display = 'none';
    selectionDisplay.innerHTML = '';
    statusEl.style.display = 'block';
    stopSelecting();
  }

  // --- Button handlers ---
  selectBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isSelecting) {
      stopSelecting();
    } else {
      startSelecting();
    }
  });

  clearBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    clearSelection();
  });

  // --- Cleanup (close panel entirely) ---
  function cleanup() {
    stopSelecting();
    window.__uxBridgeActive = false;
    panel.remove();
    overlay.remove();
    hoverLabel.remove();
  }

  // Listen for cancel from popup
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.action === 'CANCEL_SELECT') {
      stopSelecting();
    }
  });

  // Start in selection mode automatically
  startSelecting();
})();
