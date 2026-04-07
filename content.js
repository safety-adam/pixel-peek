(function () {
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

    // Hide tooltip silently if the extracted URL turns out to be truncated/invalid
    img.onerror = () => removeTooltip();

    img.src = dataUrl;
    Object.assign(img.style, {
      maxWidth:     '400px',
      maxHeight:    '370px',
      display:      'block',
      borderRadius: '4px',
    });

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

    const tw = tooltip.offsetWidth;
    const th = tooltip.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const OFFSET = 16;

    let left = clientX + OFFSET;
    let top  = clientY + OFFSET;

    if (left + tw > vw) left = clientX - tw - OFFSET;
    if (top  + th > vh) top  = clientY - th - OFFSET;

    tooltip.style.left = Math.max(4, left) + 'px';
    tooltip.style.top  = Math.max(4, top)  + 'px';
  }

  function removeTooltip() {
    if (tooltip) {
      tooltip.remove();
      tooltip = null;
    }
  }

  // ── Data URL extraction ────────────────────────────────────────────────────

  /**
   * Walk up the DOM from `el` (up to MAX_WALK ancestors) looking for any
   * element that contains a data:image URL — in an attribute or in its text.
   *
   * Returns { dataUrl, matchedEl } or null.
   *
   * Why walk up? JSON viewer extensions often wrap the string value in a
   * <span> that has child elements (quote chars, copy buttons, etc.), so the
   * hovered leaf node is an inner child rather than the span with the text.
   */
  const MAX_WALK = 5;

  function findDataUrl(startEl) {
    let el = startEl;
    for (let i = 0; i < MAX_WALK && el && el !== document.body; i++, el = el.parentElement) {
      const url = extractFromElement(el);
      if (url) return { dataUrl: url, matchedEl: el };
    }
    return null;
  }

  /** Concatenate only the direct Text-node children of el (not descendants). */
  function ownTextContent(el) {
    let s = '';
    for (const node of el.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) s += node.textContent;
    }
    return s;
  }

  function extractFromElement(el) {
    // 1. Attributes: href / src / value
    for (const attr of ['href', 'src', 'value']) {
      const val = el.getAttribute(attr);
      if (val && val.includes('data:image')) {
        return sanitiseUrl(val);
      }
    }

    // 2. Any data-* attribute (some JSON viewers store the raw value here)
    if (el.dataset) {
      for (const val of Object.values(el.dataset)) {
        if (typeof val === 'string' && val.includes('data:image')) {
          return sanitiseUrl(val);
        }
      }
    }

    // 3. Own text nodes only — do NOT use textContent (which includes all
    //    descendant text) or we'd match every ancestor div that happens to
    //    contain a data URL somewhere deep in its subtree.
    //    We concatenate only the direct Text-node children of this element.
    const ownText = ownTextContent(el);
    if (ownText.includes('data:image')) {
      return sanitiseUrl(ownText);
    }

    return null;
  }

  /**
   * Pull the data:image URL out of a string that may contain surrounding
   * content (quotes, whitespace, other JSON).  Also strips any whitespace
   * that a JSON viewer might have inserted for line-wrapping.
   */
  function sanitiseUrl(text) {
    // Match from "data:image" up to the first unambiguous delimiter.
    // We allow \s inside the match and strip it afterwards to handle
    // viewers that insert <wbr> / newlines every N characters.
    const m = text.match(/data:image\/[A-Za-z0-9+\-./]+;base64,[A-Za-z0-9+/=\s]+/);
    if (!m) return null;
    const url = m[0].replace(/\s/g, '');
    // Require a minimum viable length (~50 chars of base64 after the header)
    return url.length > 60 ? url : null;
  }

  // ── Event listeners ────────────────────────────────────────────────────────

  document.addEventListener('mouseover', function (e) {
    const result = findDataUrl(e.target);

    if (!result) {
      // Moved onto something with no data URL — clear state
      if (activeTarget && !activeTarget.contains(e.target)) {
        activeTarget = null;
        removeTooltip();
      }
      return;
    }

    const { dataUrl, matchedEl } = result;
    if (matchedEl === activeTarget) return; // already showing for this element

    activeTarget = matchedEl;
    showTooltip(dataUrl, e.clientX, e.clientY);
  }, true);

  document.addEventListener('mousemove', function (e) {
    if (tooltip) placeTooltip(e.clientX, e.clientY);
  }, true);

  document.addEventListener('mouseout', function (e) {
    if (!activeTarget) return;
    // Hide when the mouse leaves the matched element entirely
    if (e.target === activeTarget || activeTarget.contains(e.target)) {
      if (!activeTarget.contains(e.relatedTarget)) {
        activeTarget = null;
        removeTooltip();
      }
    }
  }, true);
})();
