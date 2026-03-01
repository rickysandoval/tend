# App icons

- **icon.svg** — Full icon (cream background + T) for reference. Export to **icon.png** at 1024×1024 for the main app icon (iOS, web, fallback).
- **adaptive-icon.svg** — **Foreground only** (T shape, no background) for Android adaptive icon. Export to **adaptive-icon.png** at 1024×1024 **with transparent background**. Android uses this over `backgroundColor: "#ede3d4"` in app.config.js.

If the launcher shows only the cream color, the adaptive foreground is wrong: it must be the T on transparency, not the full icon. Use **adaptive-icon.svg** and export to PNG (e.g. open in browser → right‑click → save as PNG, or use [CloudConvert](https://cloudconvert.com/svg-to-png) with transparency).
