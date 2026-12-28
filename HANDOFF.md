# HANDOFF — yaroslavry.github.io

Updated 2026-12-28. Branch: `gallery-redesign` (from `main` at `718c12c`), not pushed.

## Now
- Nothing running in the background. Local server on port 8000 (`python3 -m http.server 8000`, repo root) may still be up.
- Just finished, committed locally on `gallery-redesign`, not pushed:
  1. Analytics automation: `tools/seo.py` adds `<script src="/js/analytics.js" async>` to every page linked from `index.html`; workflow `.github/workflows/seo.yml` runs it on push to `main`. Write-up: README "Analytics".
  2. Gallery redesign: framed exhibit layout, label (No., title, description slot, size, soundtrack), YouTube music bar, full-screen zoom view (fit / 1:1 / wheel / drag / pinch / keys), JPEG web copy + lossless PNG in zoom.

## Next
1. Wait for the user's yes, then: `git push -u origin gallery-redesign`, `gh pr create --base main`, `gh pr merge --merge`, watch Pages build (`gh api repos/YaroslavRy/YaroslavRy.github.io/pages/builds/latest`).
2. After merge: check https://yaroslavry.github.io/gallery.html on desktop and phone; GA Realtime shows visits.
3. When the user sends it: put the description into `<p class="piece__desc">` in `gallery.html`.
4. When the user sends the time of "who could deny you were the one who…": set `t=…s` on the YouTube link in `gallery.html` (bar `data-start` stays 0; long jumps stall on this upload).

## Waiting for the user
- Push + PR + merge of `gallery-redesign` (asked 2026-12-28, no answer yet).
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
