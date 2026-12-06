# Real-Browser Verification Checklist (Route A+)

Choose **Fast (6 checks)** for rapid iteration/demos, or **Release (16 checks)** for flagship delivery. Always execute against a running HTTP 206 Range server (`serve.mjs`), fix defects directly, and report honestly.

---

## Fast Tier (6 Core Checks)

- [ ] **F1. Initial load & readiness**: Text-free frame 0 displays paused (`data-state="ready"`), CTA enabled, 0 console errors, 0 HTTP 404s.
- [ ] **F2. Partial hold -> rewind**: Hold CTA ~1s (`charging`) then release -> smoothly rewinds back to `0s` (`ready`) without launching.
- [ ] **F3. Full hold -> armed -> release launch**: Hold until `100% ARMED` (`RELEASE TO LAUNCH`) -> release inside CTA -> video plays burst segment cleanly while hero overlay hides and CTA becomes non-clickable.
- [ ] **F4. End state & Replay**: Wait to end or click `Skip` -> reaches `ended` with overlay returned + completion badge; `Replay` cleanly resets to `ready`.
- [ ] **F5. Mode switcher & layout stability**: Switch `Plain` / `Still` / `Motion` -> headline Y coordinate stays fixed (0px layout jump).
- [ ] **F6. Mobile viewport**: At `390x844`, 0 horizontal overflow, hero copy and CTA remain legible and reachable.

---

## Release Tier (All 16 Regression Checks)

Includes F1-F6 plus the following 10 edge-case checks:

- [ ] **R7. Armed hold stability**: Keep holding past 100% -> stays pinned at `armed` (`chargeEndSec`) and never auto-launches before release.
- [ ] **R8. Outside-button release cancel**: Reach `charging` or `armed`, drag pointer outside CTA bounds, release -> cleanly rewinds to `ready` without launching.
- [ ] **R9. Interrupted hold cleanup**: Window `blur` or `pointercancel` mid-hold resets cleanly without stuck charging visuals.
- [ ] **R10. Rapid repeat-press guard**: Rapidly clicking/pressing CTA never spawns stacked timers or corrupted progress.
- [ ] **R11. Click suppression**: Releasing a hold never triggers a trailing `click` event that resets or restarts the sequence.
- [ ] **R12. Keyboard & Play Demo**: Focus CTA and hold `Space` or `Enter` (no `e.repeat` stacking); independent `Play Demo` plays full sequence from 0s.
- [ ] **R13. Repeated replay stability**: Run full cycle `charge -> launch -> end/skip -> Replay` 3 consecutive times with no state leak.
- [ ] **R14. Audio toggle & autoplay fallback**: `SOUND OFF / ON` toggles `aria-pressed` and `video.muted`; blocked `play()` displays recoverable alert action.
- [ ] **R15. Real navigation & honest modal**: Top anchor links smoothly scroll to sections; CTA modal opens, discloses local preview mode honestly, and closes via button/backdrop/`Escape`.
- [ ] **R16. Reduced motion & relative paths**: `prefers-reduced-motion: reduce` disables headline shake/flash; built HTML contains zero hardcoded local absolute paths.

---

## Mandatory Report Template

When finishing Stage 4, always include:
1. **Tier executed**: `Fast (6/6)` or `Release (16/16)` + tested URL.
2. **Error summary**: Console errors, page errors, failed network requests (`404`).
3. **Key screenshots inspected**: Ready, Armed, Burst/Playing, Final/Ended (plus Mobile).
4. **Honest limitations / unverified items**: Explicitly list anything simulated or inaccessible (e.g., physical touchscreen long-press simulated via desktop viewport; direct JS `video.currentTime` read unavailable in sandbox).
