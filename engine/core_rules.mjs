// AUTO-GENERATED from spec/core_rules.json via scripts/generate_all.mjs — DO NOT HAND-EDIT
export const CORE_RULES = {
  "version": "2.0.0",
  "gameName": "RIFT RAGE",
  "edition": "V2 Unstable Rift Edition",
  "players": {
    "min": 3,
    "max": 5,
    "primary": 4
  },
  "playtimeMinutes": "20-30",
  "cardSizeMm": {
    "w": 63.5,
    "h": 88.9
  },
  "hp": {
    "starting": 20,
    "max": 25,
    "riftEscalationCap": 3
  },
  "board": {
    "centralSectors": 1,
    "maxCrew": 4,
    "maxBoosts": 3,
    "maxCursesPerPlayer": 3,
    "handLimit": 7,
    "startingHandSize": 4,
    "drawPerTurn": {
      "faction": 1,
      "shared": 1
    },
    "passBonusSharedDraw": 1,
    "powerRiserBonus": 2
  },
  "crown": {
    "minPowerToHold": 1,
    "holderWinsTies": true
  },
  "seatEquity": {
    "seat1SkipRound1Strike": true,
    "startingHandBySeat": [
      4,
      4,
      4,
      5,
      5
    ],
    "startingHpDeltaBySeat": [
      0,
      0,
      0,
      0,
      0
    ]
  },
  "decks": {
    "factionDeckSize": 12,
    "factionUniqueDesigns": 6,
    "sharedDeckSize": 48,
    "sharedUniqueDesigns": 24,
    "sectorsCount": 12
  },
  "hardware": {
    "hpDialRange": "0-25",
    "centralHeatTower": true,
    "heatRingHeight": 1,
    "powerRiserBonus": 2,
    "dominanceCrownMarksLeader": true,
    "curseTokenMarksCurse": true
  },
  "sleeves": {
    "factionDecks": "6x12 (72x Color-Coded)",
    "sharedDeck": "48x Black",
    "sectors": "12x Blue",
    "factionsAndRefs": "8x Clear/Gold (6 Boards + 2 Refs)"
  },
  "designGuardrails": {
    "maxAbilityWords": 20,
    "maxDirectDamagePerCard": 5,
    "zeroEnergyMath": true,
    "zeroClipHardware": true,
    "noPermanentUnitLoss": true,
    "noUncompensatedForcedDiscard": true
  },
  "balance": {
    "primaryPlayerCount": 4,
    "winRateTolerancePct": 6,
    "fpaMaxDeltaPct": 6,
    "deadCardMinPlayRatePct": 0.5,
    "autoIncludeMaxWinRatePct": 45,
    "smokeGames": 300,
    "auditGames": 600
  },
  "safety": {
    "maxRoundsSafetyCap": 30
  }
};
