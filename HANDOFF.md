# HANDOFF — yaroslavry.github.io

Updated 2026-12-29. Branch: `gallery-zoom-levels` (from `main` at `2ed5e86`), merged to `main` via PR.

## Now
- Nothing running in the background. Local server on port 8000 may still be up.
- Live on `main`: analytics automation (PR #4), gallery redesign (PR #4), gallery zoom levels (this PR).
- Gallery zoom levels: tile grid → 2 per row → 1 per row (pinch, ⌘/Ctrl + scroll, + / −, buttons). Label order: name / info / description / soundtrack. Empty info/description hidden live, dashed on localhost. Music pauses when leaving level 1.

## Next
1. Check https://yaroslavry.github.io/gallery.html on a real iPhone (pinch, Safari gesture events not tested).
2. When the user sends them: fill `<p class="piece__info">` and `<p class="piece__desc">` in `gallery.html`.
3. When the user sends the time of "who could deny you were the one who…": set `t=…s` on the YouTube link (bar `data-start` stays 0; long jumps stall on this upload).
4. With more pieces: consider `data-level="grid"` as the start level.

## Waiting for the user
- Artwork description text.
- Start time of the lyric line for the YouTube link.
- `flame-head-viewer` commit `8bfe3a1` (GNM head update) is not on `main`; user has not asked for a PR.

## Results
| Item | Value |
|---|---|
| Artwork original | `assets/gallery/she-is-a-journey.png`, 1640×2360, 4.5 MB, lossless |
| Web copy | `assets/gallery/she-is-a-journey.jpg`, JPEG q90, 450 KB, same size |
| Gallery check | 1440/1280/900/390 px wide: no console errors, no sideways overflow |
| Zoom view check | open, PNG swap, click→1:1, drag, wheel, key 0, Esc: all pass (headless Chrome) |
| Analytics | GA4 `G-129QRHXWWJ` via `js/analytics.js` on 14 pages; 12 found by the crawler |
| Not verified | pinch on a real phone; PNG load time on the live site |

## Decisions
- Music via YouTube (RCA upload `BuYMJz_EACI`), thin custom bar; full song for everyone beats Spotify's 30 s preview.
- Embedded YouTube can't start music videos far in (stalls), so bar plays from 0:00 + "listen from …" link to YouTube.
- Analytics: one shared file, one include line per page; counted only on the live domain.
- Glyph animation folder renamed `projects/cellular-automaton/` → `projects/glyphs/`; card titled "Work in progress. . .".
- Female FLAME preset: identity shapes 1–18 set from the user's screenshot (19–40 unchanged).

## Live links
- Site: https://yaroslavry.github.io/ (served from `main`)
- PRs: #1 gallery/cards/rename, #2 female preset, #3 analytics — all merged.
- Branches on GitHub: `flame-head-viewer`, `site-analytics`.
