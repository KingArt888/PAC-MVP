# Wellness Reel V2

Run from the project root:

```powershell
node media-mvp/generate.cjs
```

Produces `output/wellness-reel-v2.mp4`: 1080 × 1920, 30 fps, 20 seconds, H.264 + AAC. V1 remains in `output/wellness-reel.mp4`.

Uses your unchanged `assets/voice/voiceover.m4a`, English phrase subtitles and one deterministically selected `_en` track from `assets/music/`. Missing voice or English music causes a clear error. The current track is `track-01_en.mp3`; music ducks beneath narration. The four English tracks were copied from the existing `music/track-0N en.mp3` files into the requested naming/layout; originals remain untouched.

Reuses real `pages/wellness.html`, `js/wellness.js`, `pages/weekly-individual.html`, `js/weekly-individual.js`, existing Athlete Core modules and PAC styles. Browser-only framing focuses the actual controls, analysis, dated readiness trend and weekly coach condition panel. Selecting MD-2 → MD-1 → MD shows actual selected-day context with the latest check-in, not a future-readiness prediction. The 20% Wellness result reflects the demo subjective-readiness input of 2/10.

Synthetic data exists only in a fresh browser's in-memory adapter. Production Firebase/auth scripts are excluded from the local response, external requests are blocked, and no real database or persistent browser profile is used. Existing PAC production files were not modified. Hashes of 149 production files and git status outside this folder are checked before/after generation. Original MVP scripts are preserved in `output/v2/original-mvp/`.

Files: `capture.cjs` captures real UI; `demo-backend.js` supplies session-only data; `demo.json` holds scores; `audio.cjs` validates/mixes local media; `subtitles.json` holds phrase cues; `export-v2.cjs` assembles video; `generate.cjs` runs everything and safety checks. V1 `export.cjs` remains unchanged. Exact changed/added paths are listed in `output/v2/changed-files.txt`.

Verification and previews: `output/v2/capture-check.json`, `safety-check.json`, `generation-log.json`, `contact-sheet.jpg`, plus separate voice/music stems. Caption: `output/caption-v2.txt`. Generation verifies full MP4 decoding, dimensions, duration, both audio stems and narration dominance.

Dependencies reused: existing Codex Playwright runtime, installed Edge and FFmpeg under `outputs/teaser-en/tooling/`. Optional overrides: `PAC_PLAYWRIGHT_ROOT`, `PAC_BROWSER_CHANNEL`, `FFMPEG_PATH`, `PAC_FONT_PATH`. No new framework or root package edits. Rerunning regenerates V2 outputs only.
