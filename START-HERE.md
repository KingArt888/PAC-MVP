# Start here

1. **Start:** Open a terminal in the ProAthleteCare project folder and run:
   ```powershell
   node media-mvp/start.cjs
   ```
   Keep the terminal open. The browser opens automatically when possible. Startup checks the local rendering tools and explains anything missing.
2. **Open:** http://localhost:4318
3. **Make a Reel:** Choose PRODUCT, EDUCATION, PROBLEM / SOLUTION or REACH. Select a scenario, edit its text, choose music and optional narration, then **Build Preview**. Check the preview and click **Generate Final Reel**. Only one generation runs at a time. The result has Play, Open Output Folder, Copy Caption and Create Another. Local presets save settings for reuse.
4. **Find videos:** Finished MP4s are in `media-mvp/output/<scenario>/reel.mp4`. Previews are separate in `output/<scenario>/preview/`. Recent Reels shows the latest finished video for each scenario. Original successful runs and diagnostic captures are retained in that scenario's `runs/` folder; these use disk space. A failed capture/render does not replace the last finished Reel.
5. **Add music:** Copy MP3, WAV, M4A, AAC, OGG or FLAC files into `media-mvp/assets/music/`, then refresh the page. Names containing `_en` or `_de` appear first for that language. Use Preview Music to listen.
6. **Add voice:** Copy a local voice file into `media-mvp/assets/voice/`, refresh, and choose it under Narration. OFF means no voice. Use a 1–21 second recording matching the intended script; this tool does not generate or transcribe speech.
7. **Stop:** Press **Ctrl+C** in the server terminal. Let a generation finish first if you want its result. Finished videos remain on disk.

Everything runs locally using PAC, Node, browser automation, FFmpeg and your files. No paid API, cloud rendering, AI video credits or external upload is required. PAC demo data stays in a disposable browser session; it is not saved to the athlete database.
