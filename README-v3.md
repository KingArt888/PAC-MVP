# Wellness Reel V3 — recorded browser motion

Run from the project root:

```powershell
node media-mvp/generate-v3.cjs
```

Output: `output/wellness-reel-v3.mp4` (16 seconds, 1080×1920, H.264/AAC). V1/V2 and their commands remain unchanged.

`capture-v3.cjs` reuses the V2 local server, real PAC pages, in-memory adapter and browser automation. Chrome's compositor screencast continuously records scrolling, rating changes, actual submission/analysis and Weekly day selections MD-2 → MD-1 → MD. `export-v3.cjs` retimes three contiguous sections of that recording; the main video is not a screenshot montage. Opening/ending titles occupy two seconds each. The real weekly panel displays latest condition in the selected match-day context, not predicted future readiness.

Music is one sorted `_en` file in `assets/music/`. The old narration is never used. If `assets/voice/final-voice.wav` exists, it is automatically inserted at 2 seconds with normalization and automatic music ducking. Supply a voice recording no longer than 12 seconds to fit the 2–14 second narration window. Without it, export is music-only.

Suggested final voice script (ask your voice provider to return word/phrase timestamps):

“Poor sleep. High fatigue. Match day is coming. Track your readiness. See what condition you're bringing into match day.”

For accurate burned-in subtitles, place the returned timings in `assets/voice/final-voice.srt`. Use 3–6 words per chunk and add 2 seconds to the provider's voice-relative timestamps. The exporter automatically includes this SRT. It does not invent synchronized timings for an arbitrary voice recording. The current export has no narration subtitles because final-voice.wav has not been supplied; the main message is shown as editorial text at 11–14 seconds.

Capture evidence, full browser recording, individual compositor frames, preview and export/safety reports are in `output/v3/`. `generate-v3.cjs` verifies production hashes and external git status before/after; no database connections are permitted. All changes for V3 are new files inside media-mvp. Existing application and V2 files remain untouched.

New source files: `capture-v3.cjs`, `export-v3.cjs`, `generate-v3.cjs`, `README-v3.md`. Dependencies are the existing Playwright, Edge and FFmpeg from V2. Overrides from V2 continue to apply.
