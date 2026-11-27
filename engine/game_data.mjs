// RIFT RAGE v3.0 — Canonical V3 Base Breaker Data (6 Factions x 12-Card Decks = 72, 24 Unique -> 48 Nice & Nasty Shared, 12 Polaroid Bases)

export const DEFAULT_FACTIONS = [
  {
    id: 'F01',
    name: 'Space Cats',
    theme: 'Feline Orbital Hegemony',
    color: '#EC4899',
    tag: 'CATS',
    art: 'assets/art/F01_board.png',
    sigAArt: 'assets/art/F01_sigA.png',
    sigBArt: 'assets/art/F01_sigB.png',
    passiveName: 'Knock It Off',
    passiveRules: 'Once per turn when your Crew enters a Base: destroy 1 rival Upgrade there or deal 1 HP.',
    bossName: 'Admiral Whiskers',
    playstyle: 'Opportunistic Base ambushers that shred rival Upgrades, shrug off damage with Cat Reflexes, and surge late with 3 AM Zoomies.',
    deck: [
      { id: 'F01-1', qty: 1, name: 'Admiral Whiskers', type: 'Crew', power: 3, atk: 3, isBoss: true, isBomb: false, effect: 'CAT_WHISKERS', art: 'assets/art/F01_board.png', rules: 'First time leaving a Base, return to your hand and heal 1 HP.' },
      { id: 'F01-2', qty: 3, name: 'Alley Scrapper', type: 'Crew', power: 2, atk: 2, isBoss: false, isBomb: false, effect: 'NONE', art: 'assets/art/F01_board.png', rules: '' },
      { id: 'F01-3', qty: 2, name: 'If I Fits, I Sits', type: 'Upgrade', power: 0, atk: 0, attachTarget: 'CREW', boostPower: 2, isBoss: false, isBomb: true, effect: 'CAT_FITS', art: 'assets/art/F01_sigA.png', rules: 'Attach to your Crew: +2 Power. On Play: heal 1 HP.' },
      { id: 'F01-4', qty: 2, name: '3 AM Zoomies', type: 'Special', power: 0, atk: 0, trigger: 'BEFORE_BASE_BREAKS', isBoss: false, isBomb: true, effect: 'SPEC_CAT_ZOOMIES', art: 'assets/art/F01_sigB.png', rules: 'Before a Base breaks: Move or surge 1 of your Crew there with +2 Power.' },
      { id: 'F01-5', qty: 2, name: 'Hairball Curse', type: 'Curse', power: 0, atk: 0, attachTarget: 'CREW', isBoss: false, isBomb: false, effect: 'CURSE_CREW_2_BURN_1', art: 'assets/art/F01_board.png', rules: 'Attach to rival Crew: -2 Power and owner loses 1 HP at Start of Turn.' },
      { id: 'F01-6', qty: 2, name: 'Cat Reflexes', type: 'Special', power: 0, atk: 0, trigger: 'TAKE_DAMAGE', isBoss: false, isBomb: false, effect: 'SPEC_PREVENT_HEAL_1', art: 'assets/art/F01_board.png', rules: 'When you would take damage: Prevent that damage and heal 1 HP.' }
    ]
  },
  {
    id: 'F02',
    name: 'Janusze Biznesu',
    theme: 'Januszex Intergalactic Sp. z o.o.',
    color: '#EAB308',
    tag: 'JANUSZ',
    art: 'assets/art/F02_board.png',
    sigAArt: 'assets/art/F02_sigA.png',
    sigBArt: 'assets/art/F02_sigB.png',
    passiveName: 'Cebula Deal',
    passiveRules: 'When a rival plays a Boss Crew, heal 1 HP. Your Base breaks deal +1 HP.',
    bossName: 'Prezes w Passacie B5 TDI',
    playstyle: 'Frugal diesel-powered syndicate that taxes rival Bosses, steals Upgrades for management, and vetoes plays with Nie Ma Na Podwyzki.',
    deck: [
      { id: 'F02-1', qty: 1, name: 'Prezes w Passacie B5 TDI', type: 'Crew', power: 3, atk: 3, isBoss: true, isBomb: false, effect: 'JANUSZ_PASSAT', art: 'assets/art/F02_board.png', rules: '+1 Power for each Upgrade or Curse on this Base (max +3).' },
      { id: 'F02-2', qty: 3, name: 'Stazysta za Bog Zaplac', type: 'Crew', power: 2, atk: 2, isBoss: false, isBomb: false, effect: 'NONE', art: 'assets/art/F02_board.png', rules: '' },
      { id: 'F02-3', qty: 2, name: 'Areczku, dla Zarzadu...', type: 'Action', power: 0, atk: 0, isBoss: false, isBomb: true, effect: 'JANUSZ_ZARZAD', art: 'assets/art/F02_sigA.png', rules: 'Steal 1 rival Upgrade onto your Crew (or deal 2 HP) and heal 2 HP.' },
      { id: 'F02-4', qty: 2, name: 'Nie Ma Na Podwyzki', type: 'Special', power: 0, atk: 0, trigger: 'ANY_CARD', isBoss: false, isBomb: true, effect: 'SPEC_NOPE_BURN_2', art: 'assets/art/F02_sigB.png', rules: 'When a rival plays a card: Cancel it and deal 2 HP to its player.' },
      { id: 'F02-5', qty: 2, name: 'Faktura VAT', type: 'Curse', power: 0, atk: 0, attachTarget: 'PLAYER', isBoss: false, isBomb: false, effect: 'CURSE_PLAYER_BURN_1', art: 'assets/art/F02_board.png', rules: 'Attach to rival: Start of Turn, victim loses 1 HP.' },
      { id: 'F02-6', qty: 2, name: 'Rozmowa Roczna', type: 'Upgrade', power: 0, atk: 0, attachTarget: 'PLAYER', isBoss: false, isBomb: false, effect: 'UPG_PLAYER_HEAL_1', art: 'assets/art/F02_board.png', rules: 'Attach to you: Start of Turn, heal 1 HP.' }
    ]
  },
  {
    id: 'F03',
    name: 'Babcia Pierogi Cartel',
    theme: 'Thermonuclear Kitchen Syndicate',
    color: '#F97316',
    tag: 'BABCIA',
    art: 'assets/art/F03_board.png',
    sigAArt: 'assets/art/F03_sigA.png',
    sigBArt: 'assets/art/F03_sigB.png',
    passiveName: 'You Look Too Thin!',
    passiveRules: 'Whenever one of your Crew leaves a Base (including Base breaks), heal 1 HP.',
    bossName: 'Babcia Jadzia',
    playstyle: 'Resilient kitchen cartel that sustains through borscht healing, food-coma Curses, and Flying Slipper Action counters.',
    deck: [
      { id: 'F03-1', qty: 1, name: 'Babcia Jadzia', type: 'Crew', power: 3, atk: 3, isBoss: true, isBomb: false, effect: 'BABCIA_JADZIA', art: 'assets/art/F03_board.png', rules: 'On Play: heal 1 HP. When Babcia leaves a Base, deal 2 HP to rivals.' },
      { id: 'F03-2', qty: 3, name: 'Pierogi Apprentice', type: 'Crew', power: 2, atk: 2, isBoss: false, isBomb: false, effect: 'NONE', art: 'assets/art/F03_board.png', rules: '' },
      { id: 'F03-3', qty: 2, name: 'Eat Everything On Your Plate!', type: 'Curse', power: 0, atk: 0, attachTarget: 'CREW', isBoss: false, isBomb: true, effect: 'CURSE_CREW_2_BURN_1', art: 'assets/art/F03_sigA.png', rules: 'Attach to rival Crew: -2 Power and owner loses 1 HP at Start of Turn.' },
      { id: 'F03-4', qty: 2, name: 'Flying Slipper', type: 'Special', power: 0, atk: 0, trigger: 'ACTION_PLAYED', isBoss: false, isBomb: true, effect: 'SPEC_NOPE_BURN_2', art: 'assets/art/F03_sigB.png', rules: 'When a rival plays an Action: Cancel it and deal 2 HP to its player.' },
      { id: 'F03-5', qty: 2, name: 'Bottomless Borscht', type: 'Upgrade', power: 0, atk: 0, attachTarget: 'PLAYER', isBoss: false, isBomb: false, effect: 'UPG_PLAYER_HEAL_1', art: 'assets/art/F03_board.png', rules: 'Attach to you: Start of Turn, heal 1 HP.' },
      { id: 'F03-6', qty: 2, name: 'Kitchen Guilt', type: 'Action', power: 0, atk: 0, isBoss: false, isBomb: false, effect: 'BABCIA_GUILT', art: 'assets/art/F03_board.png', rules: 'Heal 1 HP and deal 3 HP to the highest-HP rival.' }
    ]
  },
  {
    id: 'F04',
    name: 'Haunted VHS Ghosts',
    theme: 'Be Kind, Rewind Poltergeists',
    color: '#A855F7',
    tag: 'VHS',
    art: 'assets/art/F04_board.png',
    sigAArt: 'assets/art/F04_sigA.png',
    sigBArt: 'assets/art/F04_sigB.png',
    passiveName: 'Unrewound Static',
    passiveRules: 'Once per turn when you play a Curse, zap all rivals 1 HP and heal 1 HP.',
    bossName: 'The 1987 Tracking Error',
    playstyle: 'Curse-heavy analog haunt that weakens enemy Crew, bounces leaders with Freeze Frame, and zaps the table with Static.',
    deck: [
      { id: 'F04-1', qty: 1, name: 'The 1987 Tracking Error', type: 'Crew', power: 4, atk: 4, isBoss: true, isBomb: false, effect: 'VHS_TRACKING', art: 'assets/art/F04_board.png', rules: '+1 Power for each Curse in play (max +2).' },
      { id: 'F04-2', qty: 3, name: 'CRT Poltergeist', type: 'Crew', power: 2, atk: 2, isBoss: false, isBomb: false, effect: 'NONE', art: 'assets/art/F04_board.png', rules: '' },
      { id: 'F04-3', qty: 2, name: 'Overdue Late Fee', type: 'Action', power: 0, atk: 0, isBoss: false, isBomb: true, effect: 'VHS_LATEFEE', art: 'assets/art/F04_sigA.png', rules: 'Attach a Static Curse (-1 HP/turn) to up to 2 rivals.' },
      { id: 'F04-4', qty: 2, name: 'Freeze Frame', type: 'Special', power: 0, atk: 0, trigger: 'BEFORE_BASE_BREAKS', isBoss: false, isBomb: true, effect: 'SPEC_VHS_FREEZE', art: 'assets/art/F04_sigB.png', rules: 'Before a Base breaks: Bounce 1 rival Crew there, deal 2 HP, and draw 1.' },
      { id: 'F04-5', qty: 2, name: 'Tracked Tape Curse', type: 'Curse', power: 0, atk: 0, attachTarget: 'CREW', isBoss: false, isBomb: false, effect: 'CURSE_CREW_2_BURN_1', art: 'assets/art/F04_board.png', rules: 'Attach to rival Crew: -2 Power and owner loses 1 HP at Start of Turn.' },
      { id: 'F04-6', qty: 2, name: 'Magnetic Rewind', type: 'Action', power: 0, atk: 0, isBoss: false, isBomb: false, effect: 'VHS_REWIND', art: 'assets/art/F04_board.png', rules: 'Return 1 rival Crew or Upgrade to hand and deal 3 HP.' }
    ]
  },
  {
    id: 'F05',
    name: 'Bureaucratic Raccoons',
    theme: 'Intergalactic Trash-Audit Authority',
    color: '#10B981',
    tag: 'TRASH',
    art: 'assets/art/F05_board.png',
    sigAArt: 'assets/art/F05_sigA.png',
    sigBArt: 'assets/art/F05_sigB.png',
    passiveName: 'Surprise Tax Audit',
    passiveRules: 'When a rival targets you or deals 3+ damage to you, deal 1 HP back.',
    bossName: 'Senior Auditor Trash-Panda',
    playstyle: 'Spiky audit syndicate that punishes aggressors, confiscates rival assets with Form 1099, and shreds cards with Paper Shredder.',
    deck: [
      { id: 'F05-1', qty: 1, name: 'Senior Auditor Trash-Panda', type: 'Crew', power: 4, atk: 4, isBoss: true, isBomb: false, effect: 'TRASH_AUDITOR', art: 'assets/art/F05_board.png', rules: 'On Play: deal 1 HP to each living rival and heal 2 HP.' },
      { id: 'F05-2', qty: 3, name: 'Permit Clerk', type: 'Crew', power: 2, atk: 2, isBoss: false, isBomb: false, effect: 'NONE', art: 'assets/art/F05_board.png', rules: '' },
      { id: 'F05-3', qty: 2, name: 'Form 1099-CONFISCATE', type: 'Action', power: 0, atk: 0, isBoss: false, isBomb: true, effect: 'TRASH_CONFISCATE', art: 'assets/art/F05_sigA.png', rules: 'Steal 1 rival Upgrade or non-Boss Crew (or deal 3 HP) and heal 2 HP.' },
      { id: 'F05-4', qty: 2, name: 'Dumpster Fire', type: 'Action', power: 0, atk: 0, isBoss: false, isBomb: true, effect: 'TRASH_DUMPSTER', art: 'assets/art/F05_sigB.png', rules: 'Deal 3 HP to one rival and 1 HP to all other rivals.' },
      { id: 'F05-5', qty: 2, name: 'Red Tape', type: 'Curse', power: 0, atk: 0, attachTarget: 'CREW', isBoss: false, isBomb: false, effect: 'CURSE_CREW_3_DRAW_1', art: 'assets/art/F05_board.png', rules: 'Attach to rival Crew: -3 Power. On Play: draw 1 Nice & Nasty card.' },
      { id: 'F05-6', qty: 2, name: 'Paper Shredder', type: 'Special', power: 0, atk: 0, trigger: 'ANY_CARD', isBoss: false, isBomb: false, effect: 'SPEC_NOPE_SHRED', art: 'assets/art/F05_board.png', rules: 'When a rival plays a card: Cancel it and destroy 1 rival Upgrade or deal 2 HP.' }
    ]
  },
  {
    id: 'F06',
    name: 'Disco Pigeon Mafia',
    theme: 'Funkadelic Rooftop Syndicate',
    color: '#06B6D4',
    tag: 'PIGEON',
    art: 'assets/art/F06_board.png',
    sigAArt: 'assets/art/F06_sigA.png',
    sigBArt: 'assets/art/F06_sigB.png',
    passiveName: 'Zero-Fucks Strut',
    passiveRules: 'You win ALL Base control ties automatically and ignore the first Curse damage each turn.',
    bossName: 'Don Coo-leone',
    playstyle: 'Base-stealing disco mobsters who win every power tie, shrug off Curses, and hijack rival Actions with Mirror-Ball Copycat.',
    deck: [
      { id: 'F06-1', qty: 1, name: 'Don Coo-leone', type: 'Crew', power: 2, atk: 2, isBoss: true, isBomb: false, effect: 'PIGEON_DON', art: 'assets/art/F06_board.png', rules: 'On Play: attach a +2 Power Riser Upgrade to Don Coo-leone.' },
      { id: 'F06-2', qty: 3, name: 'Rooftop Bouncer', type: 'Crew', power: 2, atk: 2, isBoss: false, isBomb: false, effect: 'NONE', art: 'assets/art/F06_board.png', rules: '' },
      { id: 'F06-3', qty: 2, name: 'Windshield Special', type: 'Action', power: 0, atk: 0, isBoss: false, isBomb: true, effect: 'PIGEON_SPLASH', art: 'assets/art/F06_sigA.png', rules: 'Deal 2 HP to target rival and attach a -1 HP/turn Curse to them.' },
      { id: 'F06-4', qty: 2, name: 'Mirror-Ball Copycat', type: 'Special', power: 0, atk: 0, trigger: 'ACTION_PLAYED', isBoss: false, isBomb: true, effect: 'SPEC_HIJACK', art: 'assets/art/F06_sigB.png', rules: 'When a rival plays an Action: Hijack it and choose its new target!' },
      { id: 'F06-5', qty: 2, name: 'Glitter Fever', type: 'Upgrade', power: 0, atk: 0, attachTarget: 'CREW', boostPower: 2, isBoss: false, isBomb: false, effect: 'UPG_PWR_2', art: 'assets/art/F06_board.png', rules: 'Attach to your Crew: +2 Power.' },
      { id: 'F06-6', qty: 2, name: 'Bread Crumb Bribe', type: 'Action', power: 0, atk: 0, isBoss: false, isBomb: false, effect: 'DRAW2_HEAL1', art: 'assets/art/F06_board.png', rules: 'Draw 2 Nice & Nasty cards and heal 1 HP.' }
    ]
  }
];

export const DEFAULT_SHARED_CARDS = [
  // NICE CARDS (10 designs = 20 cards)
  { id: 'SH01', qty: 2, alignment: 'Nice', name: 'Rift Bruiser', type: 'Crew', power: 3, atk: 3, isBomb: false, effect: 'NONE', rules: '' },
  { id: 'SH02', qty: 2, alignment: 'Nice', name: 'Plasma Gunner', type: 'Crew', power: 4, atk: 4, isBomb: false, effect: 'NONE', rules: '' },
  { id: 'SH03', qty: 2, alignment: 'Nice', name: 'Scrap Scavenger', type: 'Crew', power: 1, atk: 1, isBomb: false, effect: 'CREW_DRAW_1', rules: 'On Play: draw 1 Nice & Nasty card.' },
  { id: 'SH04', qty: 2, alignment: 'Nice', name: 'Shield Drone', type: 'Crew', power: 1, atk: 1, isBomb: false, effect: 'CREW_HEAL_2', rules: 'On Play: heal 2 HP.' },
  { id: 'SH05', qty: 2, alignment: 'Nice', name: 'Space Capybara', type: 'Crew', power: 2, atk: 2, isBomb: false, effect: 'CREW_CAPYBARA', rules: 'On Play: you and this Base leader each heal 1 HP.' },
  { id: 'SH06', qty: 2, alignment: 'Nice', name: 'Void Mercenary', type: 'Crew', power: 2, atk: 2, isBomb: false, effect: 'CREW_MERC', rules: 'On Play: deal 1 HP to this Base leader (or heal 1 HP).' },
  { id: 'SH07', qty: 3, alignment: 'Nice', name: 'Gold Power Riser', type: 'Upgrade', power: 0, atk: 0, attachTarget: 'CREW', boostPower: 2, isBomb: false, effect: 'UPG_PWR_2', rules: 'Attach to your Crew: +2 Power.' },
  { id: 'SH08', qty: 2, alignment: 'Nice', name: 'Nanite Med-Bay', type: 'Upgrade', power: 0, atk: 0, attachTarget: 'PLAYER', boostPower: 0, isBomb: false, effect: 'UPG_PLAYER_HEAL_1', rules: 'Attach to you: Start of Turn, heal 1 HP.' },
  { id: 'SH09', qty: 2, alignment: 'Nice', name: 'System Purge', type: 'Action', power: 0, atk: 0, isBomb: false, effect: 'ACT_PURGE_HEAL2', rules: 'Remove all Curses on you and your Crew, and heal 2 HP.' },
  { id: 'SH10', qty: 1, alignment: 'Nice', name: 'Emergency Medkit', type: 'Special', power: 0, atk: 0, trigger: 'TAKE_DAMAGE', isBomb: false, effect: 'SPEC_PREVENT_HEAL_2', rules: 'When you would take damage: Prevent that damage and heal 2 HP.' },

  // NASTY CARDS (14 designs = 28 cards)
  { id: 'SH11', qty: 2, alignment: 'Nasty', name: 'Rift Meltdown', type: 'Action', power: 0, atk: 0, isBomb: true, effect: 'ACT_MELTDOWN', rules: 'Deal 3 HP to all rivals.' },
  { id: 'SH12', qty: 1, alignment: 'Nasty', name: 'Tax Audit From Hell', type: 'Action', power: 0, atk: 0, isBomb: true, effect: 'ACT_AUDIT_HELL', rules: 'Steal 1 rival Upgrade and deal 3 HP to its owner.' },
  { id: 'SH13', qty: 1, alignment: 'Nasty', name: 'Hostile Takeover', type: 'Action', power: 0, atk: 0, isBomb: true, effect: 'ACT_TAKEOVER', rules: 'Steal 1 non-Boss rival Crew onto your side of that Base.' },
  { id: 'SH14', qty: 3, alignment: 'Nasty', name: 'Laser Barrage', type: 'Action', power: 0, atk: 0, isBomb: false, effect: 'ACT_BURN_3', rules: 'Deal 3 HP to any one rival.' },
  { id: 'SH15', qty: 2, alignment: 'Nasty', name: 'Airlock Yeet', type: 'Action', power: 0, atk: 0, isBomb: false, effect: 'ACT_YEET', rules: 'Bounce 1 rival Crew off a Base to hand and deal 2 HP.' },
  { id: 'SH16', qty: 2, alignment: 'Nasty', name: 'Spiky Curse Mine', type: 'Curse', power: 0, atk: 0, attachTarget: 'PLAYER', isBomb: false, effect: 'CURSE_PLAYER_BURN_1', rules: 'Attach to rival: Start of Turn, victim loses 1 HP.' },
  { id: 'SH17', qty: 2, alignment: 'Nasty', name: 'Rusty Shackles', type: 'Curse', power: 0, atk: 0, attachTarget: 'CREW', isBomb: false, effect: 'CURSE_CREW_2', rules: 'Attach to rival Crew: -2 Power while cursed.' },
  { id: 'SH18', qty: 2, alignment: 'Nasty', name: 'Gravity Anchor', type: 'Curse', power: 0, atk: 0, attachTarget: 'CREW', isBomb: false, effect: 'CURSE_CREW_1_BURN_1', rules: 'Attach to rival Crew: -1 Power and owner loses 1 HP each turn.' },
  { id: 'SH19', qty: 1, alignment: 'Nasty', name: 'Hot Potato Bomb', type: 'Curse', power: 0, atk: 0, attachTarget: 'PLAYER', isBomb: false, effect: 'CURSE_POTATO_2', rules: 'Attach to rival: Start of Turn, victim loses 2 HP, then discards this.' },
  { id: 'SH20', qty: 4, alignment: 'Nasty', name: 'NOPE!', type: 'Special', power: 0, atk: 0, trigger: 'ANY_CARD', isBomb: false, effect: 'SPEC_NOPE', rules: 'When a rival plays a card: Cancel it.' },
  { id: 'SH21', qty: 2, alignment: 'Nasty', name: 'Double NOPE!', type: 'Special', power: 0, atk: 0, trigger: 'SPECIAL_PLAYED', uncancellable: true, isBomb: false, effect: 'SPEC_DOUBLE_NOPE', rules: 'When a rival plays a Special: Uncancellable! Cancel that Special.' },
  { id: 'SH22', qty: 2, alignment: 'Nasty', name: 'Spell Hijack!', type: 'Special', power: 0, atk: 0, trigger: 'ACTION_PLAYED', isBomb: false, effect: 'SPEC_HIJACK', rules: 'When a rival plays an Action: Hijack it and choose its new target!' },
  { id: 'SH23', qty: 2, alignment: 'Nasty', name: 'Ambush Drop!', type: 'Special', power: 0, atk: 0, trigger: 'BEFORE_BASE_BREAKS', isBomb: false, effect: 'SPEC_AMBUSH', rules: 'Before a Base breaks: Deploy a 3-Power Ambush Crew onto that Base.' },
  { id: 'SH24', qty: 2, alignment: 'Nasty', name: 'Uno Reverse!', type: 'Special', power: 0, atk: 0, trigger: 'TAKE_DAMAGE', isBomb: false, effect: 'SPEC_UNO_REVERSE', rules: 'When you would take damage: Reflect all of it back to the source!' }
];

export const DEFAULT_SECTORS = [
  {
    id: 'S01', pack: 'Eldritch Void', name: "Sunken Spire of R'lyeh", art: 'assets/art/S01.png',
    breakpoint: 9, blastDamage: 3, effectType: 'ONGOING', effect: 'BASE_CURSE_ON_DEPLOY',
    rules: 'Ongoing: First Crew you deploy here each turn attaches a -1 HP Curse to a rival.'
  },
  {
    id: 'S02', pack: 'Eldritch Void', name: 'Whispering Ossuary', art: 'assets/art/S02.png',
    breakpoint: 8, blastDamage: 3, effectType: 'ONGOING', effect: 'BASE_LEADER_HEAL_1',
    rules: 'Ongoing: At Start of Turn, this Base leader heals 1 HP.'
  },
  {
    id: 'S03', pack: 'Eldritch Void', name: 'Altar of the Blind God', art: 'assets/art/S03.png',
    breakpoint: 9, blastDamage: 3, effectType: 'ONGOING', effect: 'BASE_LEADER_DRAW_1',
    rules: 'Ongoing: At Start of Turn, this Base leader draws 1 Nice & Nasty card.'
  },
  {
    id: 'S04', pack: 'Eldritch Void', name: 'Non-Euclidean Library', art: 'assets/art/S04.png',
    breakpoint: 10, blastDamage: 4, effectType: 'BREAK', effect: 'BASE_BREAK_DRAW_2',
    rules: 'Break: Winner blasts rivals for 4 HP and draws 2 Nice & Nasty cards.'
  },
  {
    id: 'S05', pack: 'Eldritch Void', name: 'Chasm of Crawling Chaos', art: 'assets/art/S05.png',
    breakpoint: 9, blastDamage: 3, effectType: 'BREAK', effect: 'BASE_BREAK_SPLASH_ALL_2',
    rules: 'Break: Winner blasts rivals for 3 HP, then ALL players take 2 HP splash.'
  },
  {
    id: 'S06', pack: 'Eldritch Void', name: 'Star-Spawn Nursery', art: 'assets/art/S06.png',
    breakpoint: 11, blastDamage: 4, effectType: 'ONGOING', effect: 'BASE_CREW_PLUS_1',
    rules: 'Ongoing: Every Crew deployed here gets +1 Power.'
  },
  {
    id: 'S07', pack: 'Derelict Mega-Station', name: 'Leaking Fusion Core', art: 'assets/art/S07.png',
    breakpoint: 8, blastDamage: 4, effectType: 'BREAK', effect: 'BASE_BREAK_BURN_1',
    rules: 'Break: Winner blasts rivals for 4 HP; non-winners lose 1 extra HP.'
  },
  {
    id: 'S08', pack: 'Derelict Mega-Station', name: 'Airlock Bay 09', art: 'assets/art/S08.png',
    breakpoint: 9, blastDamage: 3, effectType: 'BREAK', effect: 'BASE_BREAK_BOUNCE_OTHER',
    rules: 'Break: Winner blasts rivals for 3 HP and bounces 1 rival Crew elsewhere to hand.'
  },
  {
    id: 'S09', pack: 'Derelict Mega-Station', name: 'Black-Market Medbay', art: 'assets/art/S09.png',
    breakpoint: 10, blastDamage: 3, effectType: 'BREAK', effect: 'BASE_BREAK_PURGE_HEAL_2',
    rules: 'Break: Winner blasts rivals for 3 HP, purges all Curses, and heals 2 HP.'
  },
  {
    id: 'S10', pack: 'Derelict Mega-Station', name: 'Cryo-Vault Zeta', art: 'assets/art/S10.png',
    breakpoint: 10, blastDamage: 4, effectType: 'ONGOING', effect: 'BASE_UPGRADE_PLUS_1',
    rules: 'Ongoing: Upgrades on Crew here grant +1 extra Power.'
  },
  {
    id: 'S11', pack: 'Derelict Mega-Station', name: 'Orbital Targeting Array', art: 'assets/art/S11.png',
    breakpoint: 9, blastDamage: 3, effectType: 'BREAK', effect: 'BASE_BREAK_SNIPE_2',
    rules: 'Break: Winner blasts rivals for 3 HP and deals 2 extra HP to highest-HP rival.'
  },
  {
    id: 'S12', pack: 'Derelict Mega-Station', name: 'Gravity Well Hub', art: 'assets/art/S12.png',
    breakpoint: 11, blastDamage: 4, effectType: 'ONGOING', effect: 'BASE_LEADER_PING_1',
    rules: 'Ongoing: At Start of Turn, this Base leader deals 1 HP to highest-HP rival.'
  }
];
