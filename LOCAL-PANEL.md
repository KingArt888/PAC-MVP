# Local PAC Content Control

Start from the project root:

```powershell
node media-mvp/start.cjs
```

Open **http://localhost:4318**. Alternatively, double-click **Launch Media.vbs** in this folder: it starts Node hidden and opens the browser. Keep the Node server running while generating. Reopening the launcher uses the running panel. `PAC_MEDIA_PORT` can select another port.

Select category/scenario, EN or DE, an approved local track (or rotation), narration on/off, an available voice file and pacing. The panel previews the hook, story, modules, script and target duration. Click **Generate Reel**; progress follows preparing → capturing → rendering → audio mixing → exporting → done. The output can be played inline, opened in the default player, or opened in Explorer, alongside caption and metadata. One job runs at a time.

Existing CLI commands and output paths are unchanged. The panel invokes `generate.cjs --scenario <id>` with a validated local options file. No framework, paid API, cloud service, publishing or voice generation was added. No production PAC source files are modified.

## Real drill assets

The old generic scene nodes have been replaced with position-only placeholders. Before recording, an isolated browser opens the **real drill-canvas-editor page**. Its unmodified `createEquipment` and `defaultMeta` factories build the player, ball and cone objects. A response-only bridge exposes those factory functions without changing production files. The resulting saved-drill objects are passed to the **real drill-player**.

The renderer loads the actual `player_run_A…D.png` / yellow-kit sprites and the existing `PACPlayerKit` recoloring/number logic. The original movement, equipment and ball playback modules animate them. The editor's scheduler and reels modules remain available in that isolated editor; the working FFmpeg pipeline remains the export path. Capture fails if animated images are absent or any generic fallback sprite exists.

Prepared drill controls: football/rugby, vertical/horizontal view, 3–8 players, team/opponent shirt colors and numbers/cones/ball toggles, plus native 1×/1.5×/2×/3× playback speed. This is a prepared local passing drill with sport-specific motion, not a new drill editor. Cloud/Firebase saved drills are not queried. Local saved drills are supported: place a native PAC JSON export (one drill or an array, including PAC dictionary-packed exports) in `assets/drills/`, then reload the panel. Only exports with player objects and motion clips are listed. Saved drills retain authored positions, paths, roster and kits; the roster/color controls apply only to the prepared drill. Cloud accounts and production browser storage are never read.

## Live drill preview

Choose **Reach → Football movement animation → Drill**, then **Preview Drill**. This embeds the actual PAC player with autoplay/looping. It stays hidden until actual PNG sprites load with zero generic fallback figures. Change settings and preview again; **Generate Reel** uses the same scene factory and continuous browser capture. The latest exported MP4 remains available separately under Latest output. Text sits outside the recorded field; prepared cue banners are suppressed. Horizontal fields retain the native full-field fit so players/paths stay visible, rather than being stretched or rebuilt.

Limitations: prepared drills use illustrative local data; saved drills must be exported locally (maximum 120 seconds, retimed into the short Reel). Native speed controls source playback; final timing also follows the existing Reel pacing/audio settings. No editor or cloud-library picker is duplicated. Missing sprites cause preview/export failure instead of generic figures. Native runtime animations and field styles remain PAC's own.

## Local files and language

Approved music lives in `assets/music`; voice inputs in `assets/voice`. Existing German songs were copied from `media-mvp/music` into canonical `_de` filenames; originals remain unchanged. The dropdowns scan available files automatically on page load.

EN/DE story text, captions and scripts live in scenario JSON. Native PAC UI labels use the selected language where the production module supports it. Some native module labels remain English. Voice files must match the selected script and language. Narration timing is estimated from speech intervals unless the matching voice-basename JSON provides phrase timestamps. Pacing also adjusts voice speed mildly; the final duration adapts to voice length. No voice is generated here.

The existing Playwright module path is recorded in `runtime.json`, so normal launches do not require Codex-specific shell variables. If the bundled runtime is moved by an app update, set `PAC_PLAYWRIGHT_ROOT` or update this file. Existing Node, Edge and FFmpeg are reused.

## Verification

`output/ui-audit/` contains desktop/mobile previews and verification reports. Tested: UI-triggered German drill export, selected track, fast pacing, five real sprites/no fallback, product export, rugby/horizontal/three-player capture, numbers/cones/ball off, HTTP video ranges, single-job and local-request guards. Only disposable browser storage is used during capture; external network requests are blocked.

Files added/changed are listed in `output/ui-audit/files.txt`. Production hashes are checked separately and on every generation.

## Daily manual workflow

1. Start with `node media-mvp/start.cjs` or the existing launcher; open http://localhost:4318.
2. Choose a scenario and language. Hook, Main message, Final text / CTA and Caption start from that scenario's defaults. Scenario/language/drill changes load their defaults; ordinary text edits stay local to the current export.
3. Choose the drill when relevant, music and optional local narration. All music files are listed, with `_en` or `_de` first. Preview Music plays the selected local file. Selecting a voice enables it automatically; OFF disables narration. Files must match the intended spoken script; matching JSON cue files remain supported. No transcription or voice service is added.
4. Set duration (Short/Normal/Longer), pacing, 1–4-second opening hook, text/subtitle/logo/final-branding switches and music/voice volumes. Duration is relative to the scenario; voice can extend it to avoid cutting speech. Text and subtitles are independent. Logo switches control added branding, not branding inside actual PAC screens.
5. Build Preview creates a separate 540×960 MP4 with faster encoding and the real continuous capture, selected text and mixed audio. Inspect it in the panel, then Generate Final Reel for 1080×1920. Preview does not overwrite the final output. Source capture still takes real playback time. Final export uses the same settings with higher resolution; native UI motion may differ slightly between recordings.
6. Save Current Settings with a name. Load Preset restores scenario, language, copy, drill, track, voice, volumes and video settings. Presets are local JSON files in `media-mvp/presets/`; saving creates a new entry and preserves earlier entries.

Outputs: `output/<scenario>/preview/reel.mp4` and `output/<scenario>/reel.mp4`, each with caption and metadata. The panel labels the result Preview or Final. The PAC Module / Source labels identify native capture, prepared demo data and real drill playback.

No production files, paid APIs, cloud storage, posting, or editor architecture changes. `output/daily-controls-audit/` contains workflow and rendering checks.
