# RIFT RAGE v2.0 — MTG-Sleeve Production, Online Printers & Zero-Clip 3D Guide

## 1. 100% Magic: The Gathering Sleeve Compatibility
Every single card in **Rift Rage**—Draft Cards, Faction Boards, Signature Cards, Environment Sectors, and Player Reference Cards—uses standard **MTG Poker dimensions (`63.5 × 88.9 mm` / `2.5" × 3.5"`)**.

### Two Print Modes Built Into the Web Lab (`app/index.html`)
1. **Home MTG-Sleeve Slip Mode (`62 × 87 mm`) — *Best for Fast Prototyping***
   - Slightly inset (`1.5 mm` narrower/shorter than an MTG card) so printed paper slips slide smoothly into **Dragon Shield, Ultra PRO, Katana, or penny sleeves** in front of a bulk MTG land/common card with **zero corner buckling**!
   - Open `app/index.html` → **Tab 4: Online Printer & PnP Studio** → click **Print A4 MTG-Sleeve Sheets (`62×87mm`)** (or use `print-and-play/printable_deck.html`).
   - Recommended **MTG Sleeve Color Coding**:
     - `25× Black` = Era I Draft Deck
     - `25× Red` = Era II Draft Deck
     - `25× Purple` = Era III Draft Deck
     - `12× Blue` = Environment Sector Cards
     - `23× Clear or Gold` = 6 Faction Boards + 12 Signatures + 5 Player Reference Cards

2. **Commercial Online Printer Mode (`822 × 1122 px @ 300 DPI`) — *Best for Retail Finish***
   - Exact **MakePlayingCards (MPC)**, **BoardGamesMaker**, and **The Game Crafter** poker upload spec:
     - Final Trim: `2.5" × 3.5"` (`63.5 × 88.9 mm` = `750 × 1050 px`) — fits MTG sleeves identically!
     - Full Bleed: `+36 px` (`1/8"` / `3 mm`) on all 4 sides → **`822 × 1122 px`**
     - Safe Text Zone: `36 px` inside trim (`72 px` from outer edge)
   - In `app/index.html` → **Tab 4**, export individual or batch 300-DPI PNGs (guides automatically hidden on export) + the matching `RIFT_RAGE_CARD_BACK_822x1122.png`!
   - **Pro Tip for The Game Crafter:** Poker decks print in 18-card sheets. **108 cards (6 sheets)** fits the ENTIRE game cleanly: `75 Draft + 12 Sectors + 18 Factions/Signatures + 3 Player Reference Cards = 108`!

---

## 2. Zero-Clip FDM 3D Printing Guide (`models-3d/stl/`)
All v2.0 `.stl` meshes are verified single-volume watertight, **support-free**, and require **zero clipping onto miniatures**:

| STL File | Qty (5 Players) | Suggested Filament Color | Gameplay Role |
| :--- | :---: | :--- | :--- |
| `collapse_pedestal.stl` | 5 | Obsidian / Dark Gray | Base placed on each Sector Card |
| `collapse_ring.stl` | 20 | Translucent Orange / Yellow | Interlocking `+1` Collapse Tower ring |
| `hazard_tower_ring.stl` | 12 | Neon Red / Toxic Purple | Spiky interlocking ring that poisons the Tower (`+1` Height + Bounty + Rot) |
| `power_riser.stl` | 10 | Metallic Gold / Cyan | Loose `Ø23.2mm` gravity-drop pedestal (`+2 Power`, zero clipping!) |
| `dominance_crown.stl` | 2 per player | Player's faction color | Drops loosely onto Tower top to mark Sector leader |
| `curse_mine.stl` | 10 | Red / Black | Chunky mine tossed onto rival Faction Card (`−2 Glory` at Era end) |
| `grunt_pawn.stl` | 6 per player | Player's faction color | Power 1 unit (`Ø22mm` base drops cleanly into Power Risers) |
| `champion_monolith.stl` | 1 per player | Player's faction color | Unique Champion with top `18mm` Emblem socket |
| `emblem_CATS/JANUSZ/VOID/SWARM/REPO/CAPY.stl` | 1 each | Contrasting filament (M600 swap at `Z=2.0mm`) | Custom press-fit Faction Crest |
| `rage_dial_base.stl` + `rage_dial_top.stl` | 1 set/player | Black wheel + Faction cover | 2-piece snap `0–9` Energy tracker |

**Recommended Slicer Settings:** `0.20mm` layer height (`0.16mm` for Rage Dials), `0.4mm` nozzle, `15%` Gyroid infill, **Supports OFF**.
