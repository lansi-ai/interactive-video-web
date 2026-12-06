---
name: interactive-video-web
description: Use when building a cinema-grade interactive video launch website (Route A+) driven by video.currentTime state machines (e.g. hold-to-ignite), or when processing/stitching AI or live-action hero videos into a reusable interactive web page with real-browser QA.
---

# Interactive Video Launch Website Workflow (Route A+)

Build photoreal interactive launch websites where a **text-free video canvas** handles 100% of scene realism and motion while **independent HTML/CSS/JS** handles typography, navigation, state-driven controls, and modals via `video.currentTime`.

## 0. Confirm 4 flexible choices first (only ask what is unspecified)

1. **Asset entry**:
   - **Full**: AI hero mockup -> optional text removal -> AI video -> build
   - **Image-first**: User provides hero image -> AI video -> build
   - **Video-first**: User provides existing MP4(s) -> skip straight to Stage 2
2. **Video structure**: Single clip (8-12s) or multi-clip director's cut (12-25s stitched via FFmpeg).
3. **Trigger mode**: `hold` (hold-to-charge, production-ready) — or note if a custom trigger (`scroll` / `chapter`) is requested.
4. **QA tier**: `fast` (6 core browser checks, rapid iteration) or `release` (16 full regression checks, flagship delivery).

## 1. Five-stage backbone (hard gates)

### Stage 1: Visual direction & raw video (skip if Video-first)
- Read [prompts.md](./prompts.md) for reusable prompt templates (hero mockup, text removal, single-shot video, end-frame continuation, and cross-industry swap table).
- **Gate**: Composition must preserve a clean typography safe zone (typically dark left 35%). Final video input MUST contain zero baked-in UI text, buttons, or fake cursors.

### Stage 2: Frame inspection, timeline calibration & video encoding
Never guess timeline timestamps. Inspect real frames and standardize encoding with the bundled CLIs under `./scripts/`:

1. **Inspect frames & find exact cut/trigger points**:
   ```sh
   python scripts/inspect-frames.py <clip1.mp4> [clip2.mp4 ...] --out ./frame-sheets
   ```
   Open the generated contact sheet PNG(s) and record exact seconds for:
   - `chargeEndSec` (peak charge right before burst)
   - `burstStartSec` (first frame of launch/reveal)
   - `uiReturnSec` (stable reveal frame where UI safely fades back in)
   - `endHoldSec` (final heroic frame before clip end)

2. **Standardize or stitch video + extract `poster.webp` & `end.webp`**:
   - Single clip:
     ```sh
     node scripts/prepare-video.mjs --input raw.mp4 --out assets/<slug>-hero.mp4
     ```
   - Multi-clip director's cut (using a `cuts.json` manifest):
     ```sh
     node scripts/prepare-video.mjs --cuts cuts.json --out assets/<slug>-hero.mp4
     ```
- **Gate**: Output MUST use frequent keyframes (`-g 10`), `yuv420p`, `+faststart`, and matching `poster.webp` / `end.webp` so forward/reverse `video.currentTime` scrubbing is smooth.

### Stage 3: Config-driven site assembly
Scaffold a new project from the reusable engine (do not rewrite the state machine from scratch):
```sh
node scripts/new-project.mjs <slug> --brand "<BRAND>" --title "<Page Title>"
```
- Put brand copy, calibrated `timeline` markers, `media` relative paths (`./assets/...`), `sections`, and copy labels in `sites/<slug>/config.js`.
- Keep all interaction logic in `engine/interactive-video-engine.js` (`mountInteractiveVideoHero(config)`), which enforces:
  - Media readiness guard (`loadeddata` / `canplay`) and error recovery alert
  - Single `requestAnimationFrame` loop with Pointer Capture (`pointerdown/up/cancel`), outside-button cancel, `blur`/`visibilitychange` reset, and post-hold click suppression
  - Keyboard `Space`/`Enter` hold with `e.repeat` filtering and `prefers-reduced-motion` compliance
  - Default muted playback + `SOUND OFF/ON` toggle + `play()` rejection fallback
  - Independent `Play Demo`, `Skip`, and `Replay` controls
  - `Plain` / `Still` / `Motion` zero-layout-jump comparison switcher
  - Real anchor scrolling and honest preview-mode modal (never fabricate backend submission)
- Build with `npm run build` (`node scripts/build.mjs`) and serve through the HTTP 206 Partial Content server (`npm run serve` / `node scripts/serve.mjs`).

### Stage 4: Real-browser verification & fix loop
- Read [qa-checklist.md](./qa-checklist.md) and execute either the **Fast (6-item)** or **Release (16-item)** checklist in a real browser against the running local server.
- Fix any defect directly and re-verify before reporting completion.
- **Gate**: Report 0 console/page errors, 0 HTTP 404s, key-state visual checks, and **explicitly list any simulated or unverified items**.

### Stage 5: Delivery & optional public deployment
- Default delivery: local preview URL, built bundle, `assets/` directory, calibrated timeline summary, and QA report.
- **Human boundary**: Never create cloud accounts, authorize OAuth, or enable paid hosting on the user's behalf. Only deploy publicly when explicitly requested, verifying media size limits first and re-testing the live public URL afterward.

## Reference files
- Prompt templates & cross-industry swap table: [prompts.md](./prompts.md)
- Tiered QA checklist (Fast 6 / Release 16) & report format: [qa-checklist.md](./qa-checklist.md)
- Reusable runtime engine: [engine/interactive-video-engine.js](./engine/interactive-video-engine.js)
- Starter template & CLI tools: [starter/](./starter/) and [scripts/](./scripts/)
