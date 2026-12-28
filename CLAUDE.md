# YaroslavRy.github.io — working notes for Claude

## Checking pages in the browser
When a page needs a visual check (layout, 3D, animation), use the built-in browser pane:

1. Serve the site folder on the user's computer with a local server, for example `python3 -m http.server 8000` from the repo root. If the server is already running, do not start another one.
2. Open the page with `preview_start` (for example `http://localhost:8000/projects/gnm-head/index.html`). Add a query string such as `?v=2` after each edit so the browser does not reuse the old file.
3. Read the console for errors with `read_console_messages` (`onlyErrors: true`).
4. Check the page state with `javascript_tool`: element sizes, canvas size, and status text.
5. Take a screenshot at `scale: 0.6` to confirm what is drawn. Use `find` and click by `ref` to test controls such as preset buttons.
6. Report what was observed in the screenshot and the console, and say what was not verified.

Do not commit or push unless the user asks. Keep edits to files in the repo; do not delete files without approval.

## Projects
- `projects/fourier-mellin/` — Fourier–Mellin explainer.
- `projects/light-and-form/` — Light & Form viewer; compact GNM data lives in `gnm-compact/`.
- `projects/gnm-head/` — browser GNM head (zoom, detail levels, presets, lighting).
- `projects/shadow-hand/` — Shadow Hand teleoperation write-up; media is rendered by `python -m shadow_hand.media` in the shadow-hand repo and copied into `media/`.

## Analytics
- Google Analytics is loaded from `js/analytics.js` only. Every public page has `<script src="/js/analytics.js" async></script>` right after `<meta charset>`. Do not paste inline gtag snippets into pages.
- `tools/seo.py` (run by `.github/workflows/seo.yml` on push to `main`) adds the line to every page linked from `index.html`. Pages nothing links to are not found: add the line to those by hand. Details: "Analytics" in README.md.
- The script counts visits only on `yaroslavry.github.io`, so localhost checks send nothing.
