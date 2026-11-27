---
name: release-and-qa
description: >-
  Use this skill to run final automated and visual browser verification across
  the Web Lab, standalone printable V1 booklet, PnP sheets, and dist/ bundle.
---

# Release & Visual QA Verification Runbook

## Steps

1. **Automated Harness & Build Gate:**
   ```sh
   npm run harness:verify
   ```
   Confirms zero SSOT drift, all CI checks passing (`scripts/test.mjs`), 600-game 4P balance + FPA gate passing, and fresh `dist/` bundle (`dist/index.html`, `dist/assets/art/`, `dist/docs/v1_export.html`, `dist/print-and-play/printable_deck.html`, `dist/models-3d/stl/`).
2. **Local Static Server Check:**
   Start `python3 -m http.server 8765 --directory dist` as a background daemon.
3. **Browser Visual & Interactive Playtest (via `browser` subagent):**
   - `http://localhost:8765/index.html`:
     - Verify `0` JS/console errors and `0` broken images.
     - Tab 1: Verify generated rules match `spec/core_rules.json` and board snapshot toggles work.
     - Tab 2: Verify Borderless MTG Full-Art Polaroid cards + `<dialog>` zoom modal.
     - Tab 3: Play 3+ Human turns with Auto-Play Opponent Turns enabled; verify the **Single Table / Multi-Table LLM Watch** toggle renders cleanly and displays the static-mode guidance banner when served from `dist/` without `playtest_server.mjs`.
     - Tab 6: Verify `822x1122` canvas renders card artwork cleanly.
   - `http://localhost:8765/docs/v1_export.html` and `http://localhost:8765/print-and-play/printable_deck.html`:
     - Verify `0` console errors, all images load, and ink-saver toggle works.
4. **Teardown:**
   Kill the temporary HTTP server daemon before replying.
