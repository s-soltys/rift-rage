# RIFT RAGE — Friend Faction Builder & Balance Budget

One of the best parts of **Rift Rage** is letting every friend invent **any faction they want**—from Lovecraftian Void Cultists to Cyber-Sharks, Medieval Tax Collectors, or Aggressive Capybaras.

Because 80% of the gameplay comes from the **Shared Era Draft Deck**, designing a new faction takes only **15 minutes** and stays balanced as long as you follow the **10-Point Faction Budget**.

---

## 1. Anatomy of a Faction
Every custom faction consists of exactly **4 elements** (fits on 1 tarot/half-letter Faction Board + 2 Poker-size Signature Cards + 1 custom 18mm 3D Emblem Disc):

1. **Faction Identity:** Name, Theme Tagline, and Filament Color (or 18mm Emblem icon).
2. **1× Faction Passive:** An always-on rule tweak that defines how you break the game.
3. **1× Champion Ability:** A special power unique to your **Power 3 Champion** (active while your Champion is on the board).
4. **2× Signature Cards:** Each Era after drafting, you choose **1** of these 2 cards to put into your hand. (One is usually a **Combat** or **Sabotage** trick; the other is an **Action/Engine** play.)

---

## 2. The 10-Point Balance Budget
Every faction has **10 Design Points (DP)** to spend across its Passive, Champion, and 2 Signature Cards. You may spend up to **+2 extra DP** ONLY if you take a matching **Faction Flaw (−1 or −2 DP)**!

### A. Faction Passive (Spend 2–4 DP)
| Cost | Power Level | Examples |
| :--- | :--- | :--- |
| **2 DP** | **Minor Economy / Positioning** | Start each Era with +1 Energy; OR Marching costs 0 Energy once per Era; OR Deploy 1 Grunt for 0 Energy once per Era. |
| **3 DP** | **Triggered Engine (1×/turn or conditional)** | Gain +1 Glory whenever your unit is destroyed; OR Whenever you snap a Curse Ring onto an enemy, gain +1 Energy; OR When a Sector collapses where you placed 2nd/3rd, gain +2 bonus Glory. |
| **4 DP** | **Core Rule-Breaker** | You win ties in Raids; OR Your units may enter Scorched Sectors; OR Whenever an opponent Raids a Sector you are in, steal 1 Energy from them first. |

### B. Champion Ability (Spend 2–4 DP)
*Baseline Champion: Costs 2 Energy to Deploy, Power 3, adds +1 Collapse Ring on Deploy.*
| Cost | Power Level | Examples |
| :--- | :--- | :--- |
| **2 DP** | **Stat / Combat Edge** | Power 4 instead of 3; OR Starts with a free Buff Ring when deployed; OR Immune to Curse Ring −1 Power penalty. |
| **3 DP** | **Tactile Trigger / Disruption** | On Deploy: snap 1 Curse Ring onto an enemy unit in the same Sector; OR On Death: deal 1 Collapse Ring + destroy 1 enemy Grunt here; OR Enemy units in this Sector cost +1 Energy to move out. |
| **4 DP** | **Apex Threat** | When your Champion wins a Raid, steal 2 Glory from each loser; OR May deploy into ANY Sector during Call to Arms (ignoring adjacency) by paying 1 Energy. |

### C. Signature Cards (Spend 1–3 DP each; Total 2–5 DP)
*Remember: You only pick **1** of your 2 Signature Cards each Era, so they should offer two meaningfully different tactical paths!*
| Cost | Card Power Benchmark | Examples |
| :--- | :--- | :--- |
| **1 DP** | **Utility / Solid Combat** | `Cost 0, Combat +3` (standard reliable punch); OR `Cost 1, Action`: Move 2 enemy Grunts to adjacent Sectors. |
| **2 DP** | **Signature Nasty Play** | `Cost 1, Sabotage`: Snap 2 Curse Rings onto enemy units in 1 Sector; OR `Cost 0, Combat +2`: If you lose this Raid, steal 2 Glory from the winner; OR `Cost 1, Action`: Add +2 Collapse Rings to any Sector. |
| **3 DP** | **Game-Swinging Haymaker** | `Cost 2, Action`: Force an immediate Raid on a Sector you are NOT in (watch rivals kill each other); OR `Cost 0, Combat +5` (if you win, destroy 1 of your own units here); OR `Cost 1, Sabotage`: Steal 1 Buff Ring or tucked Upgrade from an opponent. |

### D. Optional Faction Flaws (Refund −1 or −2 DP)
Want a crazy **4 DP Passive** AND a **4 DP Champion**? Take a fun weakness!
- **−1 DP (Fragile/Clunky):** Your Champion costs **3 Energy** to deploy instead of 2; OR You only have **5 Grunts** instead of 6.
- **−1 DP (Telegraphed):** You must play your Signature Card face-up on the table during the Era (everyone sees it coming!).
- **−2 DP (Glass Cannon / Cursed):** You start every Era with **−1 Energy**; OR Whenever your Champion dies, the killer gets **+3 bonus Glory**!

---

## 3. The 4 "Anti-Unfun" Guardrails (Read Before Playtesting!)
Mean interaction is awesome—*stalling* or *player elimination* is not. Avoid these 4 traps:
1. **No Permanent Unit Loss:** Units always return to reserve when destroyed so nobody gets locked out of the game.
2. **No Forced Card Discard Without Compensation:** Making someone discard a drafted card feels awful if they lose their whole Era plan. Instead, **steal Energy, force movement, add Curse Rings, or tax Glory**!
3. **Cap Direct Glory Theft at 3 VP per Card:** Stealing 2–3 Glory feels deliciously nasty without invalidating someone's whole game.
4. **Keep Text Under 25 Words per Ability:** If an ability takes a paragraph to explain, simplify it so cards stay readable at poker size (`63×88mm`).

---

## 4. Fillable Friend Faction Worksheet
Copy and fill this out (or use the interactive **Rift Rage Studio** builder) to add a friend's faction to `data/factions.csv`:

```markdown
### Faction Name: ___________________________
- **Creator:** _______________ | **Filament Color / Emblem:** _______________
- **Theme Pitch (1 line):** ________________________________________________

1. **Passive Power (__ DP):**
   > [Name]: _________________________________________________________________

2. **Champion Name & Power (__ DP):**
   > [Champion Name] (Power 3, Cost 2): ______________________________________

3. **Signature Card A (__ DP):**
   > [Card Name] | Type: [Combat/Sabotage/Action] | Cost: [0-2]
   > Effect: _________________________________________________________________

4. **Signature Card B (__ DP):**
   > [Card Name] | Type: [Combat/Sabotage/Action] | Cost: [0-2]
   > Effect: _________________________________________________________________

5. **Optional Flaw (-__ DP):**
   > _________________________________________________________________________

**TOTAL BUDGET CHECK:** ____ / 10 DP
```
