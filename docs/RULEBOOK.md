<!-- AUTO-GENERATED from spec/core_rules.json + engine/game_data.mjs via `npm run generate`. Edit upstream, never this file directly. -->
# RIFT RAGE V2 Unstable Rift Edition — Official Rulebook

> **Players:** 3–5 (Balanced baseline: 4P) | **Time:** 20-30 min | **Cards:** 100% Standard **MTG** Size (`63.5 × 88.9 mm`) | **Version:** `2.0.0`

**Interactive & Printable Exports:**
- **Interactive Web Lab & Playtest Arena:** [app/index.html](../app/index.html)
- **Standalone Printable Rulebook, Setup & Full-Art Booklet:** [docs/v1_export.html](./v1_export.html)
- **63×88mm Print-and-Play Deck Sheets:** [print-and-play/printable_deck.html](../print-and-play/printable_deck.html)

---

## Learn in 2 Minutes (*Unstable Unicorns* × *King of the Hill*)
- **Zero Energy, Zero VP Math:** Everyone starts at **20 HP** (max `25`). Drop rivals to `0 HP` to eliminate them — **Last Faction Standing wins!**
- **Personal Stable + 1 Central Polaroid Sector:** Build up to **4 Crew**, **3 Boosts**, and endure up to **3 Curses**. Highest Total Crew Power wears the **Dominance Crown** (0 Power = no Crown; previous holder wins ties, except *Disco Pigeon Mafia* wins ALL ties!).
- **LIFO Instant Stack:** Play `NOPE!`, `Double NOPE!`, `Deflect!`, or Faction Instants out-of-turn to cancel cards, Strikes, or counter-`NOPE!`!

---

## The Zero-Clip 3D Pieces
Every 3D piece has **one simple rule** and never clips onto miniatures:
| 3D Piece | How You Use It | Rule |
| :--- | :--- | :--- |
| **HP Dial (`0–25`)** | Set to `20` at setup | Tracks your Faction HP. Hit `0` = eliminated! |
| **Central Heat Tower + Rings** | Place on the 1 active Sector | Crown holder adds `+1` Heat Ring at Start of Turn. Hit `heatLimit` (3–4) -> **DETONATE** + Rift Burn (`1 -> 2 -> 3` cap) & flip next Polaroid Sector! |
| **Dominance Crown** | Rest on top of the Heat Tower | Marks the player with highest Total Crew Power. |
| **Gold Power Riser** | Drop under any Crew card | `+2 Power` while active. |
| **Spiky Curse Token** | Place on an enemy Stable | Marks active Curses (max `3` per player). |

---

## Setup (1 Minute — All MTG-Sleeved!)
1. **Pick a Faction:** Take your **Faction Board**, **12-card Personal Faction Deck** (72 cards across 6 factions), and set your **HP Dial to 20**.
2. **Center of Table:** Shuffle the **12 Polaroid Sectors** and flip `1` active Sector with the **Heat Tower** at `0` rings and **Dominance Crown** beside it.
3. **Shared Deck (48 cards):** Shuffle and deal starting hands (Seat 1–3: `4` cards, Seat 4–5: `5` cards — 2 Faction + 2–3 Shared).

---

## Turn Structure (4 Fast Steps)
1. **Start of Turn:**
   - Resolve your active **Boosts**, then enemy **Curses** on your Stable.
   - If you hold the **Dominance Crown**, trigger the Central Sector's **Crown Perk** and add **+1 Heat Ring**. If `Heat >= Limit`, **DETONATE!**: resolve Sector Detonate effect, apply escalating Rift Burn (`1 -> 2 -> 3` cap), reset Heat to `0`, and flip the next Polaroid Sector.
2. **Play Phase:**
   - Play **1 card** from hand (*Crew*, *Boost*, *Curse*, or *Action*) **OR** **Pass & Draw +1 Shared card**.
   - Any living rival may interrupt on the **LIFO Instant Stack** (`NOPE!`, `Double NOPE!`, `Deflect!`, Faction Instants).
3. **Strike Phase:**
   - Choose **1 living rival** and Strike for `Crew + Boost ATK − Curse penalty`. Target (or any rival) may react with an Instant.
   - *Seat Equity:* Seat 1 skips their Strike on Round 1.
4. **End of Turn Draw:**
   - Draw **1 card from your Personal Faction Deck + 1 card from the Shared Deck** (reshuffle empty discards).
   - Discard down to **7 cards**.

---

## The 6 V2 Factions (72 Faction Cards)

| Faction | Passive | Boss Crew | Signature Bombs | 4P Telemetry |
| :--- | :--- | :--- | :--- | :--- |
| **Space Cats** (`CATS`) | **Knock It Off:** First Strike each turn: destroy 1 target Boost (or +1 HP) and add +1 Heat. | **Admiral Whiskers** | *If I Fits, I Sits* / *3 AM Zoomies* | 20.7% (-4.3%), Avg 1.7 HP |
| **Janusze Biznesu** (`JANUSZ`) | **Cebula Deal:** When a rival plays a Boss Crew, heal 2 HP. Strikes deal +1 HP to Crown Holder. | **Prezes w Passacie B5 TDI** | *Areczku, dla Zarzadu...* / *Nie Ma Na Podwyzki* | 27% (+2%), Avg 2 HP |
| **Babcia Pierogi Cartel** (`BABCIA`) | **You Look Too Thin!:** Whenever your Crew leaves play or you take 4+ Strike damage, heal 2 HP. | **Babcia Jadzia** | *Eat Everything On Your Plate!* / *Flying Slipper* | 23.2% (-1.8%), Avg 1.9 HP |
| **Haunted VHS Ghosts** (`VHS`) | **Unrewound Static:** Once per turn when you play a Curse or add Heat, zap rivals 1 HP and heal 1. | **The 1987 Tracking Error** | *Overdue Late Fee* / *Freeze Frame* | 26.3% (+1.3%), Avg 2.1 HP |
| **Bureaucratic Raccoons** (`TRASH`) | **Surprise Tax Audit:** When struck by a rival, deal 1 HP back to the attacker. | **Senior Auditor Trash-Panda** | *Form 1099-CONFISCATE* / *Dumpster Fire* | 27.2% (+2.2%), Avg 1.7 HP |
| **Disco Pigeon Mafia** (`PIGEON`) | **Zero-Fucks Strut:** You win ALL Dominance Crown ties automatically and ignore the first Curse damage each turn. | **Don Coo-leone** | *Windshield Special* / *Mirror-Ball Copycat* | 25.2% (+0.2%), Avg 2.2 HP |

---

## Algorithmic Design Guardrails (SSOT)
- **Zero Energy Math:** `true` — no energy pools or VP counting.
- **Max Direct Card Damage:** `5 HP` per card.
- **Max Ability Words:** `20` words for instant `63.5 × 88.9 mm` readability.
- **No Permanent Unit Loss:** `true` & **No Uncompensated Forced Discard:** `true`.
- **Balance Target Band:** `±6%` around `25.0%` in 4P, max First-Player Advantage delta `±6%`.
