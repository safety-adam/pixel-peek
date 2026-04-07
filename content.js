(function () {
  const DATA_IMAGE_RE = /data:image\/[^\s"'<>]+/;

  let tooltip = null;
  let activeTarget = null;

  // ── Tooltip lifecycle ──────────────────────────────────────────────────────

  function showTooltip(dataUrl, clientX, clientY) {
    if (tooltip) removeTooltip();

    tooltip = document.createElement('div');
    tooltip.setAttribute('id', 'pixel-peek-tooltip');

    Object.assign(tooltip.style, {
      position:        'fixed',
      zIndex:          '2147483647',
      background:      '#1a1a1a',
      border:          '1px solid #555',
      borderRadius:    '8px',
      padding:         '8px',
      boxShadow:       '0 6px 24px rgba(0,0,0,0.6)',
      pointerEvents:   'none',
      maxWidth:        '420px',
      maxHeight:       '420px',
      overflow:        'hidden',
      display:         'flex',
      flexDirection:   'column',
      alignItems:      'center',
      gap:             '6px',
    });

    const img = document.createElement('img');
    img.src = dataUrl;
    Object.assign(img.style, {
      maxWidth:     '400px',
      maxHeight:    '370px',
      display:      'block',
      borderRadius: '4px',
    });

    // Show a small label so the user knows the format
    const label = document.createElement('span');
    const mime = dataUrl.match(/data:([^;]+)/)?.[1] ?? 'image';
    label.textContent = mime;
    Object.assign(label.style, {
      color:      '#aaa',
      fontSize:   '10px',
      fontFamily: 'monospace',
      userSelect: 'none',
    });

    tooltip.appendChild(img);
    tooltip.appendChild(label);
    document.documentElement.appendChild(tooltip);

    placeTooltip(clientX, clientY);
  }

  function placeTooltip(clientX, clientY) {
    if (!tooltip) return;

    // Read dimensions after DOM insertion
    const tw = tooltip.offsetWidth;
    const th = tooltip.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const OFFSET = 16;
    let left = clientX + OFFSET;
    let top  = clientY + OFFSET;

    if (left + tw > vw) left = clientX - tw - OFFSET;
    if (top  + th > vh) top  = clientY - th - OFFSET;

    // Clamp to viewport edges
    left = Math.max(4, left);
    top  = Math.max(4, top);

    tooltip.style.left = left + 'px';
    tooltip.style.top  = top  + 'px';
  }

  function removeTooltip() {
    if (tooltip) {
      tooltip.remove();
      tooltip = null;
    }
  }

  // ── Data URL extraction ────────────────────────────────────────────────────

  /**
   * Returns a data:image URL found on the element, or null.
   *
   * Priority:
   *  1. href / src attribute  (e.g. <a href="data:image/...">)
   *  2. value attribute       (e.g. <input value="data:image/...">)
   *  3. Leaf text content that starts with "data:image" (trimmed)
   */
  function extractDataUrl(el) {
    // Attribute checks
    for (const attr of ['href', 'src', 'value']) {
      const val = el.getAttribute(attr);
      if (val && val.trimStart().startsWith('data:image')) {
        return val.trim();
      }
    }

    // Text-node check: only consider leaf elements (no child elements) so we
    // don't greedily match large containers that merely contain a data URL
    // somewhere deep inside.
    if (el.childElementCount === 0) {
      const text = (el.textContent || '').trim();
      if (text.startsWith('data:image')) {
        const m = text.match(DATA_IMAGE_RE);
        if (m) return m[0];
      }
    }

    return null;
  }

  // ── Event listeners ────────────────────────────────────────────────────────

  document.addEventListener('mouseover', function (e) {
    const target = e.target;
    if (target === activeTarget) return;

    const dataUrl = extractDataUrl(target);
    if (dataUrl) {
      activeTarget = target;
      showTooltip(dataUrl, e.clientX, e.clientY);
    }
  }, true);

  document.addEventListener('mousemove', function (e) {
    if (tooltip) placeTooltip(e.clientX, e.clientY);
  }, true);

  document.addEventListener('mouseout', function (e) {
    if (e.target === activeTarget) {
      activeTarget = null;
      removeTooltip();
    }
  }, true);
})();
