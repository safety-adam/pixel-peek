# Pixel Peek

A Chrome extension that renders `data:image` URLs as an inline tooltip when you hover over them — no copying, no new tabs, no manual decoding.

![Pixel Peek in action](screenshot.png)

## What it does

Whenever your cursor moves over a text node containing a `data:image` URL (e.g. in a JSON viewer, API trace, or DevTools panel), a floating preview of the image pops up next to the cursor. Move the mouse away and it disappears.

## Installation

1. Clone or download this repo
2. Open Chrome and go to `chrome://extensions`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** and select the `pixel-peek` folder

## How it works

A content script runs on every page and listens for `mouseover` events. When the hovered element (or a close ancestor) has a direct text node containing a `data:image` URL, the extension extracts the URL, creates a `<img>` element, and positions it near the cursor. The tooltip is removed on `mouseout`.

Only **own text nodes** are checked — not the full subtree — so hovering over a parent container doesn't trigger the tooltip unless that element itself holds the data URL text.
