// RIFT RAGE v2.0 — Canonical Game Data (6 Wild Factions, 36 Unique -> 75 Draft Cards, 12 Swappable Sectors)

export const DEFAULT_FACTIONS = [
  {
    id: 'F01', name: 'Space Cats', theme: 'Feline Orbital Hegemony', color: '#EC4899', tag: 'CATS',
    champCost: 2, champPower: 4, maxGrunts: 6,
    passiveDP: 3, passiveName: 'Knocked Off the Table',
    passiveRules: 'Up to 2x/Era when you March or Raid, shove 1 enemy Grunt to an adjacent Sector, stack +1 Collapse Ring there, and gain +2 Glory.',
    champDP: 3, champName: 'Admiral Whiskers',
    champRules: 'Power 4. Nine Lives: First time destroyed each Era, immediately redeploy to an adjacent Sector for 0 Energy and gain +2 Glory.',
    flawDP: 0, flawRules: 'None',
    sigA: { id: 'F01-A', name: 'If I Fits, I Sits', type: 'Action', cost: 0, power: 0, dp: 2, effect: 'CAT_FITS', rules: 'Deploy 1 free Grunt into any Sector where you have 0 units and gain +3 Glory.' },
    sigB: { id: 'F01-B', name: '3 AM Zoomies', type: 'Combat', cost: 0, power: 3, dp: 2, effect: 'CAT_ZOOMIES', rules: 'Before Combat: shove 1 enemy Grunt out to an adjacent Sector and gain +2 Glory.' }
  },
  {
    id: 'F02', name: 'Janusze Biznesu', theme: 'Januszex Intergalactic Sp. z o.o.', color: '#EAB308', tag: 'JANUSZ',
    champCost: 2, champPower: 3, maxGrunts: 6,
    passiveDP: 3, passiveName: 'Cebula Deal',
    passiveRules: 'Your first Grunt Deploy each Era costs 0 Energy. Whenever a rival deploys a Champion, gain +1 Glory out of envy (max 2/Era).',
    champDP: 3, champName: 'Prezes w Passacie B5 TDI',
    champRules: 'Wyciety DPF: On Deploy stack +1 Hazard Ring here; gains +1 Power per Hazard Ring on this Tower (max +3).',
    flawDP: 0, flawRules: 'None',
    sigA: { id: 'F02-A', name: 'Areczku, dla Zarzadu...', type: 'Sabotage', cost: 1, power: 0, dp: 2, effect: 'JANUSZ_ZARZAD', rules: 'Steal 2 Glory from the player currently in 1st place.' },
    sigB: { id: 'F02-B', name: 'Nie Ma Na Podwyzki', type: 'Combat', cost: 0, power: 2, dp: 2, effect: 'JANUSZ_PODWYZKI', rules: 'Before Combat: every opponent here loses 1 Energy (if already at 0 Energy, gain +2 extra Power).' }
  },
  {
    id: 'F03', name: 'Void-Touched Cultists', theme: 'Lovecraftian Eldritch', color: '#7C3AED', tag: 'VOID',
    champCost: 2, champPower: 4, maxGrunts: 6,
    passiveDP: 3, passiveName: 'Martyrdom Engine',
    passiveRules: 'Whenever one of your units is destroyed in a Raid or Collapse, gain +1 Glory.',
    champDP: 3, champName: 'Herald of Unmaking',
    champRules: 'Power 4. On Death: stack +1 Hazard Ring onto this Sector Tower and destroy 1 enemy Grunt here.',
    flawDP: 0, flawRules: 'None',
    sigA: { id: 'F03-A', name: 'Blasphemous Bargain', type: 'Combat', cost: 0, power: 1, dp: 2, effect: 'VOID_BARGAIN', rules: 'If you lose this Raid, steal 2 Glory from the winner and stack +1 Hazard Ring on this Sector.' },
    sigB: { id: 'F03-B', name: 'Accelerate the Rift', type: 'Action', cost: 0, power: 0, dp: 2, effect: 'VOID_ACCEL', rules: 'Destroy 1 of your Grunts anywhere to stack +2 Collapse Rings onto its Sector and gain +2 Glory.' }
  },
  {
    id: 'F04', name: 'Bio-Swarm Xenomorphs', theme: 'Eldritch Sci-Fi Parasites', color: '#10B981', tag: 'SWARM',
    champCost: 2, champPower: 3, maxGrunts: 6,
    passiveDP: 3, passiveName: 'Toxic Incubation',
    passiveRules: 'Whenever you stack a Hazard Ring or toss a Curse Mine, gain +1 Energy (max 2/Era) and +1 Glory (max 2/Era).',
    champDP: 3, champName: 'Brood Sovereign',
    champRules: 'Gains +1 Power for each other unit in this Sector (max +2).',
    flawDP: 0, flawRules: 'None',
    sigA: { id: 'F04-A', name: 'Spore Infestation', type: 'Sabotage', cost: 1, power: 0, dp: 2, effect: 'SWARM_SPORE', rules: 'Stack +1 Hazard Ring onto up to 2 different Sector Collapse Towers.' },
    sigB: { id: 'F04-B', name: 'Consume the Infected', type: 'Combat', cost: 0, power: 2, dp: 2, effect: 'SWARM_CONSUME', rules: 'Before Combat: if this Sector tower has a Hazard Ring, destroy 1 enemy Grunt here (+2 Glory).' }
  },
  {
    id: 'F05', name: 'Orbital Repo Syndicate', theme: 'Sci-Fi Hyper-Capitalists', color: '#F97316', tag: 'REPO',
    champCost: 2, champPower: 3, maxGrunts: 6,
    passiveDP: 3, passiveName: 'Hostile Takeover',
    passiveRules: 'When raided, steal 1 Energy from the Raider. When you win a contested Raid, steal 1 Glory from each loser.',
    champDP: 3, champName: 'Debt Collector Mech',
    champRules: 'On Deploy: steal 1 Glory from each opponent here (max 2) and gain +1 Energy.',
    flawDP: 0, flawRules: 'None',
    sigA: { id: 'F05-A', name: 'Asset Seizure', type: 'Sabotage', cost: 1, power: 0, dp: 3, effect: 'REPO_SEIZE', rules: 'Steal 1 Buff Riser from an enemy unit onto yours (or steal 2 Glory from the leader).' },
    sigB: { id: 'F05-B', name: 'Orbital Mercenary Strike', type: 'Combat', cost: 0, power: 4, dp: 1, effect: 'NONE', rules: 'Clean ruthless orbital firepower. No strings attached.' }
  },
  {
    id: 'F06', name: 'Weaponized Capybaras', theme: 'Unbothered Hot-Spring Cartel', color: '#06B6D4', tag: 'CAPY',
    champCost: 2, champPower: 2, maxGrunts: 6,
    passiveDP: 3, passiveName: 'Unbothered Dominance',
    passiveRules: 'You win all ties in Raids and Sector Collapses (instead of mutual destruction) and ignore Hazard Rot.',
    champDP: 3, champName: 'Grand Hot-Spring Sovereign',
    champRules: 'Base Power 2. On Deploy: drop a Buff Riser (+2 Power) under 1 of your units here and gain +1 Glory.',
    flawDP: 0, flawRules: 'None',
    sigA: { id: 'F06-A', name: 'Passive-Aggressive Splash', type: 'Sabotage', cost: 1, power: 0, dp: 2, effect: 'CAPY_SPLASH', rules: 'Toss a Curse Mine onto the leader (-2 Glory at Era end) and shove 1 enemy Grunt.' },
    sigB: { id: 'F06-B', name: 'Zen Counter-Stare', type: 'Combat', cost: 0, power: 2, dp: 2, effect: 'CAPY_COPY', rules: 'Before Combat: copy the printed Power bonus of the highest enemy revealed Combat card if higher than +2.' }
  }
];

export const DEFAULT_DRAFT_CARDS = [
  // ERA I (25 total)
  { id: 'C01', era: 1, qty: 3, name: 'Brutal Ambush', type: 'Combat', cost: 0, power: 3, effect: 'NONE', rules: 'Pure sudden violence.' },
  { id: 'C02', era: 1, qty: 2, name: 'Spiteful Martyr', type: 'Combat', cost: 0, power: 1, effect: 'LOSE_STEAL_2', rules: 'If you lose: steal 2 Glory from the winner.' },
  { id: 'C03', era: 1, qty: 2, name: 'Toxic Rift Knife', type: 'Combat', cost: 0, power: 2, effect: 'BEFORE_HAZARD_1', rules: 'Before Combat: stack +1 Hazard Ring onto this Sector Tower.' },
  { id: 'C04', era: 1, qty: 2, name: 'Tactical Bluff', type: 'Combat', cost: 0, power: 0, effect: 'LOSE_EN2_VP2', rules: 'If you lose: gain +2 Energy and +2 Glory.' },
  { id: 'C05', era: 1, qty: 3, name: 'Hex-Mine Sabotage', type: 'Sabotage', cost: 1, power: 0, effect: 'MINE_AND_STEAL_EN', rules: 'Toss 1 Curse Mine onto an opponent Board (-2 Glory at Era end) and steal 1 Energy.' },
  { id: 'C06', era: 1, qty: 2, name: 'Destabilize Sector', type: 'Sabotage', cost: 1, power: 0, effect: 'ADD_COLLAPSE_2', rules: 'Stack +2 Collapse Rings onto any 1 Sector Tower.' },
  { id: 'C07', era: 1, qty: 2, name: 'Friendly Fire', type: 'Sabotage', cost: 1, power: 0, effect: 'SHOVE_2', rules: 'Shove up to 2 enemy Grunts from 1 Sector to adjacent Sectors.' },
  { id: 'C08', era: 1, qty: 3, name: 'Gold Power Riser', type: 'Upgrade', cost: 1, power: 0, effect: 'BUFF_1_VP_1', rules: 'Drop 1 Buff Riser (+2 Power) under one of your units and gain +1 Glory.' },
  { id: 'C09', era: 1, qty: 2, name: 'Scavenger Protocol', type: 'Upgrade', cost: 1, power: 0, effect: 'TUCK_SCAVENGER', rules: 'Tuck: whenever a Sector collapses where you have a unit, gain +2 bonus Glory.' },
  { id: 'C10', era: 1, qty: 2, name: 'Scheme: Bloodied Ground', type: 'Scheme', cost: 0, power: 0, effect: 'SCH_COLLAPSE_2', rules: 'End of Era: score +4 Glory if at least 2 Sectors collapsed this Era.' },
  { id: 'C11', era: 1, qty: 1, name: 'Scheme: Toxic Wasteland', type: 'Scheme', cost: 0, power: 0, effect: 'SCH_HAZARD_2', rules: 'End of Era: score +4 Glory if 2+ Hazard Rings are stacked on Sector Towers.' },
  { id: 'C12', era: 1, qty: 1, name: 'Scheme: Glorious Ruin', type: 'Scheme', cost: 0, power: 0, effect: 'SCH_ZERO_UNITS', rules: 'End of Era: score +5 Glory if you have 0 units left on the board.' },

  // ERA II (25 total)
  { id: 'C13', era: 2, qty: 3, name: 'Orbital Haymaker', type: 'Combat', cost: 0, power: 4, effect: 'NONE', rules: 'Heavy drop-pod impact.' },
  { id: 'C14', era: 2, qty: 2, name: "Loki's Ledger", type: 'Combat', cost: 0, power: 2, effect: 'LOSE_STEAL_3_KILL', rules: 'If you lose: steal 3 Glory from the winner and destroy 1 of their Grunts here.' },
  { id: 'C15', era: 2, qty: 2, name: 'Hazard Sniper', type: 'Combat', cost: 0, power: 3, effect: 'BEFORE_HAZARD_KILL', rules: 'Before Combat: if this Tower has a Hazard Ring, destroy 1 enemy Grunt here (+2 Bounty).' },
  { id: 'C16', era: 2, qty: 2, name: 'Energy Vampire', type: 'Combat', cost: 0, power: 2, effect: 'BEFORE_STEAL_EN2', rules: 'Before Combat: steal 2 Energy from 1 opponent in this Raid.' },
  { id: 'C17', era: 2, qty: 3, name: 'Plague Tower Payload', type: 'Sabotage', cost: 1, power: 0, effect: 'HAZARD_2_SECTORS', rules: 'Stack +1 Hazard Ring onto 2 different Sector Towers.' },
  { id: 'C18', era: 2, qty: 2, name: 'Controlled Demolition', type: 'Sabotage', cost: 2, power: 0, effect: 'ADD_COLLAPSE_3', rules: 'Stack +3 Collapse Rings onto any 1 Sector Tower.' },
  { id: 'C19', era: 2, qty: 2, name: 'Repo the Pedestal', type: 'Sabotage', cost: 1, power: 0, effect: 'STEAL_BUFF', rules: 'Remove 1 Buff Riser from an enemy unit and drop it under yours (or +2 Glory if none).' },
  { id: 'C20', era: 2, qty: 2, name: 'Apex Pedestal', type: 'Upgrade', cost: 2, power: 0, effect: 'BUFF_2', rules: 'Drop 2 Buff Risers (+4 total Power) under your units.' },
  { id: 'C21', era: 2, qty: 2, name: 'Sadistic Engine', type: 'Upgrade', cost: 1, power: 0, effect: 'TUCK_SADISTIC', rules: 'Tuck: whenever you stack a Hazard Ring or place a Curse Mine, gain +2 Glory.' },
  { id: 'C22', era: 2, qty: 1, name: 'Vulture Thrusters', type: 'Upgrade', cost: 1, power: 0, effect: 'TUCK_VULTURE', rules: 'Tuck: during Call to Arms, pull 1 unit from ANY Sector.' },
  { id: 'C23', era: 2, qty: 2, name: 'Scheme: King of Wreckage', type: 'Scheme', cost: 0, power: 0, effect: 'SCH_TALLEST', rules: 'End of Era: score +6 Glory if your Dominance Crown sits on the tallest Tower.' },
  { id: 'C24', era: 2, qty: 2, name: 'Scheme: Scorched Martyr', type: 'Scheme', cost: 0, power: 0, effect: 'SCH_CHAMP_DIED', rules: 'End of Era: score +6 Glory if your Champion was destroyed this Era.' },

  // ERA III (25 total)
  { id: 'C25', era: 3, qty: 3, name: 'Nova Strike', type: 'Combat', cost: 0, power: 6, effect: 'NONE', rules: 'Cataclysmic finishing blow.' },
  { id: 'C26', era: 3, qty: 2, name: 'Mutually Assured Ruin', type: 'Combat', cost: 0, power: 3, effect: 'LOSE_NUKE_ALL', rules: 'If you lose: destroy ALL units in this Sector (including Champions!).' },
  { id: 'C27', era: 3, qty: 2, name: 'Eldritch Eclipse', type: 'Combat', cost: 0, power: 4, effect: 'BEFORE_CANCEL', rules: 'Before Combat: cancel the text abilities of all other revealed Combat cards.' },
  { id: 'C28', era: 3, qty: 2, name: 'Hazard Detonation', type: 'Combat', cost: 0, power: 2, effect: 'PWR_PER_HAZARD_3', rules: 'Gains +3 extra Power for EACH Hazard Ring on this Sector Tower.' },
  { id: 'C29', era: 3, qty: 2, name: 'Trigger the Cataclysm', type: 'Sabotage', cost: 2, power: 0, effect: 'FORCE_COLLAPSE', rules: 'Immediately COLLAPSE any Sector that has at least 2 Collapse Rings!' },
  { id: 'C30', era: 3, qty: 3, name: 'Curse Mine Barrage', type: 'Sabotage', cost: 1, power: 0, effect: 'MINE_ALL_ENEMIES', rules: 'Toss 1 Curse Mine (-2 Glory at Era end) onto EVERY opponent Board.' },
  { id: 'C31', era: 3, qty: 2, name: 'Proxy War', type: 'Sabotage', cost: 1, power: 0, effect: 'PROXY_RAID', rules: 'Force an immediate Raid in a Sector where you have 0 units; gain +2 Glory.' },
  { id: 'C32', era: 3, qty: 2, name: 'Grand Larceny', type: 'Sabotage', cost: 2, power: 0, effect: 'STEAL_3_LEADER', rules: 'Steal 3 Glory from the player currently in 1st place.' },
  { id: 'C33', era: 3, qty: 2, name: 'Omega Pedestal', type: 'Upgrade', cost: 2, power: 0, effect: 'BUFF_2_VP_2', rules: 'Drop 2 Buff Risers (+4 Power) under your units and gain +2 Glory.' },
  { id: 'C34', era: 3, qty: 1, name: 'Rift Overlord', type: 'Upgrade', cost: 1, power: 0, effect: 'TUCK_OVERLORD', rules: 'Tuck: whenever ANY unit is destroyed anywhere, gain +1 Glory.' },
  { id: 'C35', era: 3, qty: 2, name: 'Scheme: Total Domination', type: 'Scheme', cost: 0, power: 0, effect: 'SCH_DOMINATE_2', rules: 'End of Era: score +8 Glory if you hold Dominance Crowns on 2+ active Sectors.' },
  { id: 'C36', era: 3, qty: 2, name: 'Scheme: Chaos Avatar', type: 'Scheme', cost: 0, power: 0, effect: 'SCH_CHAOS_3', rules: 'End of Era: score +8 Glory if 3+ Hazard Rings or Curse Mines are active.' }
];

export const DEFAULT_SECTORS = [
  { id: 'S01', pack: 'Eldritch Void', name: "Sunken Spire of R'lyeh", collapseHeight: 5, vp: [6, 3, 1], raidBonus: 'VP2', raidLabel: '+2 Glory', twist: 'TWIST_HAZARD_ALL', twistLabel: 'Each player here stacks +1 Hazard Ring onto another Sector.' },
  { id: 'S02', pack: 'Eldritch Void', name: 'Whispering Ossuary', collapseHeight: 4, vp: [5, 3, 1], raidBonus: 'EN1_VP1', raidLabel: '+1 EN & +1 Glory', twist: 'TWIST_TAX_1ST', twistLabel: '1st place gives 2 Glory to 2nd place.' },
  { id: 'S03', pack: 'Eldritch Void', name: 'Altar of the Blind God', collapseHeight: 4, vp: [7, 2, 0], raidBonus: 'HAZARD1', raidLabel: 'Stack +1 Hazard Ring', twist: 'TWIST_ABSENT_EN', twistLabel: 'All players with 0 units here gain +1 Energy.' },
  { id: 'S04', pack: 'Eldritch Void', name: 'Non-Euclidean Library', collapseHeight: 5, vp: [5, 4, 2], raidBonus: 'EN1_VP1', raidLabel: '+1 Glory & +1 Energy', twist: 'TWIST_2ND_STEAL', twistLabel: '2nd place steals 1 Glory from 1st place.' },
  { id: 'S05', pack: 'Eldritch Void', name: 'Chasm of Crawling Chaos', collapseHeight: 4, vp: [6, 3, 2], raidBonus: 'RING1', raidLabel: '+1 Collapse Ring anywhere', twist: 'TWIST_CHAIN_RINGS', twistLabel: 'Stack +1 Collapse Ring onto BOTH adjacent Sectors!' },
  { id: 'S06', pack: 'Eldritch Void', name: 'Star-Spawn Nursery', collapseHeight: 5, vp: [6, 4, 1], raidBonus: 'BUFF1', raidLabel: 'Drop 1 Buff Riser here', twist: 'TWIST_HAZARD_PAYOUT', twistLabel: 'Each Hazard Ring here pays +2 bonus Glory to 1st place.' },
  { id: 'S07', pack: 'Derelict Mega-Station', name: 'Leaking Fusion Core', collapseHeight: 4, vp: [7, 3, 1], raidBonus: 'EN2', raidLabel: '+2 Energy', twist: 'TWIST_BLAST_ADJ', twistLabel: 'Destroy 1 Grunt in each adjacent Sector.' },
  { id: 'S08', pack: 'Derelict Mega-Station', name: 'Airlock Bay 09', collapseHeight: 4, vp: [5, 3, 1], raidBonus: 'SHOVE1', raidLabel: 'Shove 1 enemy unit', twist: 'TWIST_EVAC_1ST', twistLabel: '1st place evacuates 1 unit to an adjacent Sector.' },
  { id: 'S09', pack: 'Derelict Mega-Station', name: 'Black-Market Medbay', collapseHeight: 5, vp: [6, 3, 2], raidBonus: 'BUFF1', raidLabel: 'Drop 1 Buff Riser here', twist: 'TWIST_DETONATE_MINES', twistLabel: 'All Curse Mines detonate (-1 Glory each) and clear.' },
  { id: 'S10', pack: 'Derelict Mega-Station', name: 'Cryo-Vault Zeta', collapseHeight: 5, vp: [5, 4, 2], raidBonus: 'FREE_GRUNT', raidLabel: 'Deploy 1 free Grunt here', twist: 'TWIST_TOP2_EN', twistLabel: '1st and 2nd place each gain +1 Energy.' },
  { id: 'S11', pack: 'Derelict Mega-Station', name: 'Orbital Targeting Array', collapseHeight: 4, vp: [6, 2, 1], raidBonus: 'VP2', raidLabel: '+2 Glory', twist: 'TWIST_SNIPE_1ST', twistLabel: '1st place destroys any 1 enemy Grunt anywhere.' },
  { id: 'S12', pack: 'Derelict Mega-Station', name: 'Gravity Well Hub', collapseHeight: 6, vp: [8, 4, 2], raidBonus: 'VP2_RING1', raidLabel: '+2 Glory & +1 Ring', twist: 'TWIST_PULL_ADJ', twistLabel: 'Before scoring pull 1 unit from adjacent Sectors in!' }
];
