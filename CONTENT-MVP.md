# ProAthleteCare Content MVP

From the project root:

```powershell
node media-mvp/generate.cjs --list
node media-mvp/generate.cjs --scenario low-readiness
```

Available IDs: `low-readiness`, `match-md2`, `poor-recovery`, `coach-attention`, `gps-field-replay`, `drill-animation`.

Each command creates `output/<id>/reel.mp4`, `caption.txt`, `metadata.json` and verification files. All six initial Reels have been generated. They are 1080×1920, 16–20 seconds, with H.264 video and AAC audio. Frames come from continuous Chrome compositor recordings of real PAC pages, including scrolling, controls, exercise video/execution, coach context, replay and animation. Only the opening and ending are title cards. No screenshot montage is used. The numbered PNGs and contact sheet are QA previews, not video sources.

The original no-argument `node media-mvp/generate.cjs` still runs V2; `generate-v3.cjs` still runs V3. Those output files and source pipelines remain preserved. The original generator is archived verbatim in `content/generate-v2-preserved.cjs` (an archive, not a standalone relocated command).

## Scenario editing

Each `scenarios/<id>.json` defines category, story, hook, duration, modules, capture sequence, voice script, subtitle chunks, final message, caption, limitations and output filename. Supported capture actions live in `content/capture.cjs`. Keep each story focused; adding a definition does not magically automate an unsupported product workflow.

## Voice and music

Put narration matching the scenario's `voiceOver` text in `assets/voice/<id>.wav`. It is used automatically, normalized, inserted after the two-second hook, with music ducking. Supported narration length: 1–21 seconds. The Reel adapts within 12–25 seconds. Visual cut points follow the script phrase boundaries. Missing voice is reported in metadata and the export uses short on-screen story text instead. Existing old recordings are never silently substituted.

Phrase subtitles are automatically estimated from detected speech intervals and the known script. This is approximate alignment, not speech recognition. For precise alignment, your voice provider can supply `assets/voice/<id>.json`: an array of `{ "start": 0.2, "end": 1.8, "text": "Check your daily plan." }` using voice-relative seconds and short 3–6-word chunks. The exporter adds the two-second hook offset. Provider timing overrides automatic estimates. Match the narration to the scenario script; an unrelated recording cannot be accurately captioned without transcription.

Only supported `_en` music in `assets/music/` is eligible. Atomic numbered reservations in `output/music-selections/` rotate tracks across runs, including concurrent exports. Failed runs may consume a rotation slot. No music is downloaded or generated. The internal audio QA tone is confined to `output/content-audit/` and is never used by a published scenario.

## Product accuracy and demo limits

- **Low readiness / poor recovery:** actual Wellness submission and analysis, then an explicitly seeded coach-prescribed plan and real execution UI. The pipeline does not claim that readiness automatically rewrites or stops a plan.
- **MD-2:** actual selected-day context and existing Arm Drive Drill / Dynamic Dead Bug examples. Daily has no dedicated MD-2 advice branch. The dose is an illustrative coach prescription; the teaching cues come from the existing exercise descriptions.
- **Coach attention:** actual Clients navigation, Monitor-derived signals, selected athlete details and that athlete's Daily plan. No message is sent and no plan is edited.
- **GPS:** existing Field Replay and experimental speed analysis with a synthetic route in disposable IndexedDB. Position/speed are approximate; no professional accuracy or acceleration/deceleration metrics are claimed.
- **Reach:** an illustrative synthetic football movement drill rendered and played by the real PAC player. It is not presented as an existing coach-authored session. No stock footage or fake player UI.
- Weekly condition shows the latest check-in, not future-readiness prediction. The coach condition panel is captured in a synthetic coach context.

## Isolation and verification

`content/server.cjs` serves existing PAC pages and assets over loopback. It substitutes an isolated local backend for Firebase/auth scripts in HTTP responses only. Production source files are not rewritten. The adapter reuses the repository's QA backend with query ordering/limits implemented locally for correct latest-record selection. Browser localStorage/IndexedDB lives in a fresh context that is discarded after capture. All external requests and non-GET network calls are blocked. Exercise execution writes only to that disposable storage.

Production hashes (including GPS) and git status outside media-mvp are checked before/after every scenario run. Each MP4 is fully decoded and checked for dimensions, duration and audio. See `output/content-audit/final-verification.json` and each scenario's `safety-check.json`. Internal optional-voice/rotation validation: `node media-mvp/content/verify.cjs --audio-export` (creates only clearly labelled test outputs).

Dependencies reuse V2/V3: existing Playwright, Edge and FFmpeg; no new packages or heavy framework. Existing environment overrides remain supported. No analytics, posting, scheduling, voice cloning, learning engine or GUI was added.

## Files

Changed: `generate.cjs` (argument dispatch only; original body preserved).

Added: six `scenarios/*.json`; `content/{run,capture,export,seeds,server,safety,verify}.cjs`; the preserved generator archive; this README; six scenario output directories, music rotation reservations and content audit reports. Exact paths are recorded in `output/content-audit/changed-files.txt`.
