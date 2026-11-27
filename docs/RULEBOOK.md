<!-- AUTO-GENERATED from spec/core_rules.json + engine/game_data.mjs via `npm run generate`. Edit upstream, never this file directly. -->
# RIFT RAGE V3 Base Breaker Edition — Official Rulebook

> **Players:** 3–5 (Balanced baseline: 4P) | **Time:** 20-30 min | **Cards:** 100% Standard **MTG** Size (`63.5 × 88.9 mm`) | **Version:** `3.0.0`

**Interactive & Printable Exports:**
- **Interactive Web Lab & Playtest Arena:** [app/index.html](../app/index.html)
- **Standalone Printable Rulebook, Setup & Full-Art Booklet:** [docs/v1_export.html](./v1_export.html)
- **63×88mm Print-and-Play Deck Sheets:** [print-and-play/printable_deck.html](../print-and-play/printable_deck.html)

---

## Learn in 2 Minutes (*King of Tokyo* × *Smash Up* × *Unstable Unicorns*)
- **Zero Energy, Zero VP Math:** Everyone starts at **20 HP** (max `25`). Drop rivals to `0 HP` to eliminate them — **Last Faction Standing wins!**
- **2 Active Polaroid Bases:** Deploy Crew onto either of the **2 Active Bases** (up to **4 Crew** per Base, **3 Upgrades**, **3 Curses**). Break a Base (`Total Power >= Breakpoint`) to blast all rivals for **3–4 HP**!
- **LIFO Special Stack (5 Triggers):** Play out-of-turn `Special` cards with explicit timing: `ANY_CARD`, `ACTION_PLAYED`, `SPECIAL_PLAYED`, `BEFORE_BASE_BREAKS`, or `TAKE_DAMAGE` (`NOPE!`, `Spell Hijack!`, `Ambush Drop!`, `Uno Reverse!`).

---

## The Zero-Clip 3D Pieces
Every 3D piece has **one simple rule** and never clips onto miniatures:
| 3D Piece | How You Use It | Rule |
| :--- | :--- | :--- |
| **HP Dial (`0–25`)** | Set to `20` at setup | Tracks your Faction HP. Hit `0` = eliminated! |
| **Dominance Crown** | Place on leading Base | Marks the current leader on an Active Base (PIGEON wins ties!). |
| **Gold Power Riser** | Drop under any Crew card | `+2 Power` while active. |
| **Heat Tower + Rings** | Track Base Breakpoint | Marks accumulating Power toward Base Breakpoint (8–11). |
| **Spiky Curse Token** | Place on rival Crew/Board | Marks active Curses (max `3`). |

---

## Setup (1 Minute — All MTG-Sleeved!)
1. **Pick a Faction:** Take your **Faction Board**, **12-card Personal Faction Deck** (72 cards across 6 factions), and set your **HP Dial to 20**.
2. **Center of Table:** Shuffle the **12 Polaroid Bases** and flip **2 Active Bases** face up.
3. **Nice & Nasty Shared Deck (48 cards):** Shuffle and deal starting hands by seat (`4/5/4/4/5` cards — 2 Faction + remaining Nice & Nasty; HP deltas `+1/+0/-1/+0/+0`).

---

## Turn Structure (4 Fast Steps)
1. **Start of Turn:**
   - Resolve your active **Upgrades**, then enemy **Curses** on you and your Crew.
   - For each **Active Base** you control (strictly highest Power; *Disco Pigeon Mafia* wins all ties!), deal **1 HP** to all living rivals and trigger its `Ongoing` Base perk.
2. **Play Phase:**
   - Play up to **1 Crew** (onto Base 1 or Base 2) **AND** up to **1 Non-Crew** (*Action*, *Upgrade*, or *Curse*) in either order — **OR** if you played 0 cards, **Pass & Draw +1 Nice & Nasty card**.
   - Living rivals may interrupt on the **LIFO Special Stack**.
3. **Base Breaking (Automatic when Total Power >= Breakpoint):**
   - Open the `Before a Base breaks:` Special window (`3 AM Zoomies`, `Freeze Frame`, `Ambush Drop!`).
   - Highest Power on that Base wins (`PIGEON` wins ties, else active player wins ties, else tie = no winner & all take `2 HP` Rift Splash).
   - Winner blasts all living rivals for `blastDamage HP` (3–4 HP) + `Break` effect! All Crew & attachments there go to owners' discard piles, and a fresh Base flips from the Base Deck.
4. **End of Turn Draw:**
   - Draw **1 Personal Faction card + 1 Nice & Nasty card** (reshuffle empty discards).
   - Discard down to **7 cards**.

---

## The 6 V3 Factions (72 Faction Cards)

| Faction | Passive | Boss Crew | Signature Cards | 4P Telemetry |
| :--- | :--- | :--- | :--- | :--- |
| **Space Cats** (`CATS`) | **Knock It Off:** Once per turn when your Crew enters a Base: destroy 1 rival Upgrade there or deal 1 HP. | **Admiral Whiskers** | *If I Fits, I Sits* / *3 AM Zoomies* | 27.7% (+2.7%), Avg 1.8 HP |
| **Janusze Biznesu** (`JANUSZ`) | **Cebula Deal:** When a rival plays a Boss Crew, heal 1 HP. Your Base breaks deal +1 HP. | **Prezes w Passacie B5 TDI** | *Areczku, dla Zarzadu...* / *Nie Ma Na Podwyzki* | 24.1% (-0.9%), Avg 1.7 HP |
| **Babcia Pierogi Cartel** (`BABCIA`) | **You Look Too Thin!:** Whenever one of your Crew leaves a Base (including Base breaks), heal 1 HP. | **Babcia Jadzia** | *Eat Everything On Your Plate!* / *Flying Slipper* | 24% (-1%), Avg 1.8 HP |
| **Haunted VHS Ghosts** (`VHS`) | **Unrewound Static:** Once per turn when you play a Curse, zap all rivals 1 HP and heal 1 HP. | **The 1987 Tracking Error** | *Overdue Late Fee* / *Freeze Frame* | 21.7% (-3.3%), Avg 1.3 HP |
| **Bureaucratic Raccoons** (`TRASH`) | **Surprise Tax Audit:** When a rival targets you or deals 3+ damage to you, deal 1 HP back. | **Senior Auditor Trash-Panda** | *Form 1099-CONFISCATE* / *Dumpster Fire* | 27.2% (+2.2%), Avg 1.5 HP |
| **Disco Pigeon Mafia** (`PIGEON`) | **Zero-Fucks Strut:** You win ALL Base control ties automatically and ignore the first Curse damage each turn. | **Don Coo-leone** | *Windshield Special* / *Mirror-Ball Copycat* | 25.4% (+0.4%), Avg 1.5 HP |

---

## Algorithmic Design Guardrails (SSOT)
- **Zero Energy Math:** `true` — no energy pools or VP counting.
- **Max Direct Card Damage:** `5 HP` per card.
- **Max Ability Words:** `20` words for instant `63.5 × 88.9 mm` readability.
- **No Permanent Unit Loss:** `true` & **No Uncompensated Forced Discard:** `true`.
- **Balance Target Band:** `±6%` around `25.0%` in 4P, max First-Player Advantage delta `±6%`.
