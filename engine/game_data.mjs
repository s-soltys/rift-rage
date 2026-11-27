// RIFT RAGE v2.0 — Canonical V2 Unstable Rift Data (6 Factions x 12-Card Decks = 72, 24 Unique -> 48 Shared, 12 Polaroid Sectors)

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
    passiveRules: 'First Strike each turn: destroy 1 target Boost (or +1 HP) and add +1 Heat.',
    bossName: 'Admiral Whiskers',
    playstyle: 'Chaotic board shover that accelerates Sector Heat, sheds enemy Boosts, and bounces Admiral Whiskers back with Nine Lives.',
    deck: [
      { id: 'F01-1', qty: 1, name: 'Admiral Whiskers', type: 'Crew', atk: 4, isBoss: true, isBomb: false, effect: 'CAT_WHISKERS', art: 'assets/art/F01_board.png', rules: 'ATK 4. First time destroyed, stays in your Stable and heals 2 HP.', flavor: 'Nine lives and zero respect for gravity.' },
      { id: 'F01-2', qty: 3, name: 'Alley Scrapper', type: 'Crew', atk: 2, isBoss: false, isBomb: false, effect: 'NONE', art: 'assets/art/F01_board.png', rules: 'ATK 2. Claws out, eyes wide.', flavor: 'Hisses at laser pointers.' },
      { id: 'F01-3', qty: 2, name: 'If I Fits, I Sits', type: 'Boost', atk: 0, boostPower: 2, isBoss: false, isBomb: true, effect: 'CAT_FITS', art: 'assets/art/F01_sigA.png', rules: '+2 Strike Power. On Play: heal 2 HP.', flavor: 'If the box is hot, the cat claims it.' },
      { id: 'F01-4', qty: 2, name: '3 AM Zoomies', type: 'Action', atk: 0, isBoss: false, isBomb: true, effect: 'CAT_ZOOMIES', art: 'assets/art/F01_sigB.png', rules: 'Deal 3 HP to one rival, add +1 Heat Ring, draw 1 Shared.', flavor: 'Mach 3 across the sleeping captain.' },
      { id: 'F01-5', qty: 2, name: 'Hairball Curse', type: 'Curse', atk: 0, isBoss: false, isBomb: false, effect: 'CURSE_BURN_1_ATK_1', art: 'assets/art/F01_board.png', rules: 'Victim has -1 Strike Power and loses 1 HP at Start of Turn.', flavor: 'Wet crunch inside your space boot.' },
      { id: 'F01-6', qty: 2, name: 'Cat Reflexes', type: 'Instant', atk: 0, reactsTo: 'ANY', isBoss: false, isBomb: false, effect: 'INST_NOPE_HEAL2', art: 'assets/art/F01_board.png', rules: 'NOPE! Cancel any card or Strike and heal 2 HP.', flavor: 'Always lands upright.' }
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
    passiveRules: 'When a rival plays a Boss Crew, heal 2 HP. Strikes deal +1 HP to Crown Holder.',
    bossName: 'Prezes w Passacie B5 TDI',
    playstyle: 'Frugal diesel-powered syndicate that taxes the Crown Holder, steals Boosts for management, and vetoes raises with NOPE!',
    deck: [
      { id: 'F02-1', qty: 1, name: 'Prezes w Passacie B5 TDI', type: 'Crew', atk: 3, isBoss: true, isBomb: false, effect: 'JANUSZ_PASSAT', art: 'assets/art/F02_board.png', rules: 'ATK 3. On Play: add +1 Heat. +1 ATK per Heat Ring (max +2).', flavor: 'Wyciety DPF and 480k on the clock.' },
      { id: 'F02-2', qty: 3, name: 'Stazysta za Bog Zaplac', type: 'Crew', atk: 2, isBoss: false, isBomb: false, effect: 'NONE', art: 'assets/art/F02_board.png', rules: 'ATK 2. Unpaid internship counts as experience.', flavor: 'Coffee is a privilege, Areczek.' },
      { id: 'F02-3', qty: 2, name: 'Areczku, dla Zarzadu...', type: 'Action', atk: 0, isBoss: false, isBomb: true, effect: 'JANUSZ_ZARZAD', art: 'assets/art/F02_sigA.png', rules: 'Steal 1 Boost from the leader (or 2 HP) and heal 2 HP.', flavor: 'Bonuses are strictly for upper management.' },
      { id: 'F02-4', qty: 2, name: 'Nie Ma Na Podwyzki', type: 'Instant', atk: 0, reactsTo: 'ANY', isBoss: false, isBomb: true, effect: 'INST_NOPE_BURN2', art: 'assets/art/F02_sigB.png', rules: 'NOPE! Cancel a card or Strike and deal 2 HP to its player.', flavor: 'Tough quarter, maybe next fiscal year.' },
      { id: 'F02-5', qty: 2, name: 'Faktura VAT', type: 'Curse', atk: 0, isBoss: false, isBomb: false, effect: 'CURSE_BURN_1_ATK_1', art: 'assets/art/F02_board.png', rules: 'Victim has -1 Strike Power and loses 1 HP at Start of Turn.', flavor: 'Net 90 days payable in tears.' },
      { id: 'F02-6', qty: 2, name: 'Rozmowa Roczna', type: 'Boost', atk: 0, boostPower: 1, isBoss: false, isBomb: false, effect: 'BOOST_HEAL_1_PWR_1', art: 'assets/art/F02_board.png', rules: '+1 Strike Power. Start of Turn: heal 1 HP.', flavor: 'We are a family here.' }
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
    passiveRules: 'Whenever your Crew leaves play or you take 4+ Strike damage, heal 2 HP.',
    bossName: 'Babcia Jadzia',
    playstyle: 'Unkillable kitchen cartel that sustains through borscht healing, food-coma Curses, and Flying Slipper counter-burns.',
    deck: [
      { id: 'F03-1', qty: 1, name: 'Babcia Jadzia', type: 'Crew', atk: 3, isBoss: true, isBomb: false, effect: 'BABCIA_JADZIA', art: 'assets/art/F03_board.png', rules: 'ATK 3. On Play: heal 2 HP. On Leave: deal 2 HP to rivals.', flavor: 'Nobody leaves this orbit hungry.' },
      { id: 'F03-2', qty: 3, name: 'Pierogi Apprentice', type: 'Crew', atk: 2, isBoss: false, isBomb: false, effect: 'BABCIA_APPRENTICE', art: 'assets/art/F03_board.png', rules: 'ATK 2. When destroyed, heal 1 HP.', flavor: 'Pinching dough at sublight speed.' },
      { id: 'F03-3', qty: 2, name: 'Eat Everything On Your Plate!', type: 'Curse', atk: 0, isBoss: false, isBomb: true, effect: 'CURSE_FEAST', art: 'assets/art/F03_sigA.png', rules: 'Food Coma: victim has -2 Strike Power and loses 1 HP each turn.', flavor: 'There is still a third helping.' },
      { id: 'F03-4', qty: 2, name: 'Flying Slipper', type: 'Instant', atk: 0, reactsTo: 'ANY', isBoss: false, isBomb: true, effect: 'INST_NOPE_BURN2', art: 'assets/art/F03_sigB.png', rules: 'NOPE! Cancel a Strike or Card and deal 2 HP to its player.', flavor: 'Heat-seeking orthopedic fury.' },
      { id: 'F03-5', qty: 2, name: 'Bottomless Borscht', type: 'Boost', atk: 0, boostPower: 1, isBoss: false, isBomb: false, effect: 'BOOST_HEAL_1_PWR_1', art: 'assets/art/F03_board.png', rules: '+1 Strike Power. Start of Turn: heal 1 HP.', flavor: 'Simmering since 1985.' },
      { id: 'F03-6', qty: 2, name: 'Kitchen Guilt', type: 'Action', atk: 0, isBoss: false, isBomb: false, effect: 'BABCIA_GUILT', art: 'assets/art/F03_board.png', rules: 'Heal 2 HP and deal 3 HP to highest-HP rival.', flavor: 'I stayed up all night cooking!' }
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
    passiveRules: 'Once per turn when you play a Curse or add Heat, zap rivals 1 HP and heal 1.',
    bossName: 'The 1987 Tracking Error',
    playstyle: 'Curse-heavy analog haunt that stacks Heat Rings, drains rivals with static burn, and freezes turns with Freeze Frame.',
    deck: [
      { id: 'F04-1', qty: 1, name: 'The 1987 Tracking Error', type: 'Crew', atk: 3, isBoss: true, isBomb: false, effect: 'VHS_TRACKING', art: 'assets/art/F04_board.png', rules: 'ATK 3. +1 ATK per Heat Ring on Central Sector (max +2).', flavor: 'Adjust tracking until reality tears.' },
      { id: 'F04-2', qty: 3, name: 'CRT Poltergeist', type: 'Crew', atk: 2, isBoss: false, isBomb: false, effect: 'NONE', art: 'assets/art/F04_board.png', rules: 'ATK 2. Static whispers at 60Hz.', flavor: 'Never leave the set on channel 3.' },
      { id: 'F04-3', qty: 2, name: 'Overdue Late Fee', type: 'Action', atk: 0, isBoss: false, isBomb: true, effect: 'VHS_LATEFEE', art: 'assets/art/F04_sigA.png', rules: 'Attach Static Curse (-1 HP/turn) to up to 2 rivals and add +1 Heat.', flavor: 'Be kind, rewind, or bleed.' },
      { id: 'F04-4', qty: 2, name: 'Freeze Frame', type: 'Instant', atk: 0, reactsTo: 'ANY', isBoss: false, isBomb: true, effect: 'INST_NOPE_HEAL1_DRAW1', art: 'assets/art/F04_sigB.png', rules: 'NOPE! Cancel a Strike or Card, heal 1 HP, draw 1 Shared.', flavor: 'Paused right before the crash.' },
      { id: 'F04-5', qty: 2, name: 'Tracked Tape Curse', type: 'Curse', atk: 0, isBoss: false, isBomb: false, effect: 'CURSE_BURN_1_ATK_1', art: 'assets/art/F04_board.png', rules: 'Victim has -1 Strike Power and loses 1 HP at Start of Turn.', flavor: 'Magnetic ribbon tangled around your neck.' },
      { id: 'F04-6', qty: 2, name: 'Magnetic Rewind', type: 'Action', atk: 0, isBoss: false, isBomb: false, effect: 'VHS_REWIND', art: 'assets/art/F04_board.png', rules: 'Return 1 enemy Crew or Boost to hand and deal 3 HP.', flavor: 'Rewinding your board state back to zero.' }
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
    passiveRules: 'When struck by a rival, deal 1 HP back to the attacker.',
    bossName: 'Senior Auditor Trash-Panda',
    playstyle: 'Spiky audit syndicate that punishes attackers, confiscates rival assets with Form 1099, and torches tables with Dumpster Fire.',
    deck: [
      { id: 'F05-1', qty: 1, name: 'Senior Auditor Trash-Panda', type: 'Crew', atk: 3, isBoss: true, isBomb: false, effect: 'TRASH_AUDITOR', art: 'assets/art/F05_board.png', rules: 'ATK 3. On Play: deal 1 HP to each living rival.', flavor: 'Line 14b says your wallet is ours.' },
      { id: 'F05-2', qty: 3, name: 'Permit Clerk', type: 'Crew', atk: 2, isBoss: false, isBomb: false, effect: 'NONE', art: 'assets/art/F05_board.png', rules: 'ATK 2. Denied in triplicate.', flavor: 'Form 88 requires a stamped selfie.' },
      { id: 'F05-3', qty: 2, name: 'Form 1099-CONFISCATE', type: 'Action', atk: 0, isBoss: false, isBomb: true, effect: 'TRASH_CONFISCATE', art: 'assets/art/F05_sigA.png', rules: 'Steal 1 Boost or non-Boss Crew from a rival (or deal 3 HP).', flavor: 'Asset seizure is 99% of the law.' },
      { id: 'F05-4', qty: 2, name: 'Dumpster Fire', type: 'Action', atk: 0, isBoss: false, isBomb: true, effect: 'TRASH_DUMPSTER', art: 'assets/art/F05_sigB.png', rules: 'Deal 2 HP to one rival and 1 HP to all other rivals.', flavor: 'Clean, ruthless flaming-bin diplomacy.' },
      { id: 'F05-5', qty: 2, name: 'Red Tape', type: 'Curse', atk: 0, isBoss: false, isBomb: false, effect: 'CURSE_ATK_2', art: 'assets/art/F05_board.png', rules: 'Victim has -2 Strike Power while cursed.', flavor: 'Please hold for 47 business days.' },
      { id: 'F05-6', qty: 2, name: 'Paper Shredder', type: 'Instant', atk: 0, reactsTo: 'ANY', isBoss: false, isBomb: false, effect: 'INST_NOPE', art: 'assets/art/F05_board.png', rules: 'NOPE! Shred any card played or cancel an incoming Strike.', flavor: 'What evidence?' }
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
    passiveRules: 'You win ALL Dominance Crown ties automatically and ignore the first Curse damage each turn.',
    bossName: 'Don Coo-leone',
    playstyle: 'Crown-hogging disco mobsters who win every power tie, shrug off Curses, and bounce strikes with Mirror-Ball Copycat.',
    deck: [
      { id: 'F06-1', qty: 1, name: 'Don Coo-leone', type: 'Crew', atk: 2, isBoss: true, isBomb: false, effect: 'PIGEON_DON', art: 'assets/art/F06_board.png', rules: 'ATK 2. On Play: drop a +2 Power Boost into your Stable.', flavor: 'An offer with extra breadcrumbs.' },
      { id: 'F06-2', qty: 3, name: 'Rooftop Bouncer', type: 'Crew', atk: 2, isBoss: false, isBomb: false, effect: 'NONE', art: 'assets/art/F06_board.png', rules: 'ATK 2. Velvet rope stays shut.', flavor: 'No disco shoes, no entry.' },
      { id: 'F06-3', qty: 2, name: 'Windshield Special', type: 'Action', atk: 0, isBoss: false, isBomb: true, effect: 'PIGEON_SPLASH', art: 'assets/art/F06_sigA.png', rules: 'Deal 2 HP to target rival and attach a Windshield Curse (-1 HP/turn).', flavor: 'Freshly waxed sedan, ruined in seconds.' },
      { id: 'F06-4', qty: 2, name: 'Mirror-Ball Copycat', type: 'Instant', atk: 0, reactsTo: 'STRIKE_OR_TARGET', isBoss: false, isBomb: true, effect: 'INST_DEFLECT_HEAL1', art: 'assets/art/F06_sigB.png', rules: 'Deflect! Redirect a Strike or targeted card to another rival; heal 1 HP.', flavor: 'Right back at you, baby.' },
      { id: 'F06-5', qty: 2, name: 'Glitter Fever', type: 'Boost', atk: 0, boostPower: 2, isBoss: false, isBomb: false, effect: 'BOOST_PWR_2_ONPLAY_HEAL1', art: 'assets/art/F06_board.png', rules: '+2 Strike Power. On Play: heal 1 HP.', flavor: 'Sequins are forever.' },
      { id: 'F06-6', qty: 2, name: 'Bread Crumb Bribe', type: 'Action', atk: 0, isBoss: false, isBomb: false, effect: 'DRAW2_HEAL2', art: 'assets/art/F06_board.png', rules: 'Draw 2 Shared cards and heal 2 HP.', flavor: 'Sourdough opens every door.' }
    ]
  }
];

export const DEFAULT_SHARED_CARDS = [
  // CREW (6 designs = 13 cards)
  { id: 'SH01', qty: 3, name: 'Rift Bruiser', type: 'Crew', atk: 2, isBomb: false, effect: 'NONE', rules: 'ATK 2. Solid frontline brawler.', flavor: 'Punch first, ask dimensions later.' },
  { id: 'SH02', qty: 2, name: 'Plasma Gunner', type: 'Crew', atk: 3, isBomb: false, effect: 'NONE', rules: 'ATK 3. Heavy laser support.', flavor: 'Runs hot and hits harder.' },
  { id: 'SH03', qty: 2, name: 'Scrap Scavenger', type: 'Crew', atk: 1, isBomb: false, effect: 'CREW_DRAW_1', rules: 'ATK 1. On Play: draw 1 Shared card.', flavor: 'One bot trash is another bot treasure.' },
  { id: 'SH04', qty: 2, name: 'Shield Drone', type: 'Crew', atk: 1, isBomb: false, effect: 'CREW_HEAL_2', rules: 'ATK 1. On Play: heal 2 HP.', flavor: 'Beep boop, trauma patched.' },
  { id: 'SH05', qty: 2, name: 'Pyro Saboteur', type: 'Crew', atk: 2, isBomb: false, effect: 'CREW_HEAT_1', rules: 'ATK 2. On Play: add +1 Heat Ring to the Sector.', flavor: 'Matches sold separately.' },
  { id: 'SH06', qty: 2, name: 'Void Stalker', type: 'Crew', atk: 2, isBomb: false, effect: 'CREW_PING_CROWN', rules: 'ATK 2. On Play: deal 1 HP to the Crown Holder.', flavor: 'Heavy is the head.' },

  // BOOST (4 designs = 8 cards)
  { id: 'SH07', qty: 3, name: 'Gold Power Riser', type: 'Boost', atk: 0, boostPower: 2, isBomb: false, effect: 'BOOST_PWR_2', rules: '+2 Strike Power while in your Stable.', flavor: 'Higher ground wins fights.' },
  { id: 'SH08', qty: 2, name: 'Overclocked Core', type: 'Boost', atk: 0, boostPower: 1, isBomb: false, effect: 'BOOST_HEAT_1_PWR_1', rules: '+1 Strike Power. Start of Turn: add +1 Heat Ring.', flavor: 'Safety limiter removed.' },
  { id: 'SH09', qty: 2, name: 'Nanite Med-Bay', type: 'Boost', atk: 0, boostPower: 1, isBomb: false, effect: 'BOOST_HEAL_1_PWR_1', rules: '+1 Strike Power. Start of Turn: heal 1 HP.', flavor: 'Patching meatbags since 1986.' },
  { id: 'SH10', qty: 1, name: 'Thorns Plating', type: 'Boost', atk: 0, boostPower: 1, isBomb: false, effect: 'BOOST_THORNS_1', rules: '+1 Strike Power. When struck, deal 1 HP back.', flavor: 'Touch it and regret it.' },

  // CURSE (4 designs = 7 cards)
  { id: 'SH11', qty: 2, name: 'Spiky Curse Mine', type: 'Curse', atk: 0, isBomb: false, effect: 'CURSE_BURN_1', rules: 'Start of Turn: victim loses 1 HP.', flavor: 'No clipping needed—just drop the bomb.' },
  { id: 'SH12', qty: 2, name: 'Rusty Shackles', type: 'Curse', atk: 0, isBomb: false, effect: 'CURSE_ATK_2', rules: 'Victim has -2 Strike Power while cursed.', flavor: 'Hard to swing in handcuffs.' },
  { id: 'SH13', qty: 2, name: 'Gravity Anchor', type: 'Curse', atk: 0, isBomb: false, effect: 'CURSE_BURN_1_ATK_1', rules: 'Victim has -1 Strike Power and loses 1 HP each turn.', flavor: 'Everything weighs ten tons.' },
  { id: 'SH14', qty: 1, name: 'Hot Potato Bomb', type: 'Curse', atk: 0, isBomb: false, effect: 'CURSE_POTATO_2', rules: 'Start of Turn: victim loses 2 HP, then discards this Curse.', flavor: 'Catch!' },

  // ACTION (5 designs = 10 cards, including 3 Bombs)
  { id: 'SH15', qty: 2, name: 'Rift Meltdown', type: 'Action', atk: 0, isBomb: true, effect: 'ACT_MELTDOWN', rules: 'Deal 3 HP to all rivals and add +1 Heat Ring.', flavor: 'Warning: containment integrity 4%.' },
  { id: 'SH16', qty: 1, name: 'Tax Audit From Hell', type: 'Action', atk: 0, isBomb: true, effect: 'ACT_AUDIT_HELL', rules: 'Steal 1 Boost from a rival and deal 3 HP to them.', flavor: 'Penalties compounded per second.' },
  { id: 'SH17', qty: 1, name: 'Hostile Takeover', type: 'Action', atk: 0, isBomb: true, effect: 'ACT_TAKEOVER', rules: 'Steal 1 non-Boss Crew from a rival into your Stable.', flavor: 'Your staff works for us now.' },
  { id: 'SH18', qty: 3, name: 'System Purge', type: 'Action', atk: 0, isBomb: false, effect: 'ACT_PURGE_HEAL2', rules: 'Remove all Curses on you and heal 2 HP.', flavor: 'Clean reboot in safe mode.' },
  { id: 'SH19', qty: 3, name: 'Laser Barrage', type: 'Action', atk: 0, isBomb: false, effect: 'ACT_BURN_3', rules: 'Deal 3 HP to any one rival.', flavor: 'Subtlety is overrated.' },

  // INSTANT (5 designs = 10 cards)
  { id: 'SH20', qty: 4, name: 'NOPE!', type: 'Instant', atk: 0, reactsTo: 'ANY', isBomb: false, effect: 'INST_NOPE', rules: 'Cancel any card just played or an incoming Strike.', flavor: 'Not on my watch.' },
  { id: 'SH21', qty: 2, name: 'Double NOPE!', type: 'Instant', atk: 0, reactsTo: 'ANY', uncancellable: true, isBomb: false, effect: 'INST_DOUBLE_NOPE', rules: 'Uncancellable! Cancel any card, Strike, or NOPE! on stack.', flavor: 'Say NOPE again. I dare you.' },
  { id: 'SH22', qty: 2, name: 'Deflect!', type: 'Instant', atk: 0, reactsTo: 'STRIKE_OR_TARGET', isBomb: false, effect: 'INST_DEFLECT', rules: 'Redirect an incoming Strike or targeted card to another rival.', flavor: 'Wrong address.' },
  { id: 'SH23', qty: 1, name: 'Emergency Medkit', type: 'Instant', atk: 0, reactsTo: 'STRIKE', isBomb: false, effect: 'INST_MEDKIT', rules: 'Cancel an incoming Strike against you and heal 2 HP.', flavor: 'Duct tape and adrenaline.' },
  { id: 'SH24', qty: 1, name: 'Shatter Ray', type: 'Instant', atk: 0, reactsTo: 'CARD', isBomb: false, effect: 'INST_NOPE_BURN1', rules: 'NOPE! Cancel a card just played and deal 1 HP to its player.', flavor: 'Return to sender in pieces.' }
];

export const DEFAULT_SECTORS = [
  {
    id: 'S01', pack: 'Eldritch Void', name: "Sunken Spire of R'lyeh", art: 'assets/art/S01.png',
    heatLimit: 3, crownPerk: 'CROWN_DRAIN_1', crownPerkLabel: 'Crown: Deal 1 HP to all rivals.',
    detonateEffect: 'DET_CURSE_ALL', detonateLabel: 'Detonate: Rivals take Rift Burn and +1 Curse Mine.',
    flavor: 'Non-Euclidean stone oozes starlight.'
  },
  {
    id: 'S02', pack: 'Eldritch Void', name: 'Whispering Ossuary', art: 'assets/art/S02.png',
    heatLimit: 3, crownPerk: 'CROWN_HEAL_1', crownPerkLabel: 'Crown: Heal 1 HP.',
    detonateEffect: 'DET_BURN_2', detonateLabel: 'Detonate: Rivals take 2 HP plus Rift Burn.',
    flavor: 'The bones remember every betrayal.'
  },
  {
    id: 'S03', pack: 'Eldritch Void', name: 'Altar of the Blind God', art: 'assets/art/S03.png',
    heatLimit: 3, crownPerk: 'CROWN_DRAW_1', crownPerkLabel: 'Crown: Draw 1 Shared card.',
    detonateEffect: 'DET_ABSENT_HEAL', detonateLabel: 'Detonate: Rivals take Rift Burn; lowest-HP heals 2.',
    flavor: 'Madness pays best from a safe distance.'
  },
  {
    id: 'S04', pack: 'Eldritch Void', name: 'Non-Euclidean Library', art: 'assets/art/S04.png',
    heatLimit: 4, crownPerk: 'CROWN_DRAW_1', crownPerkLabel: 'Crown: Draw 1 Shared card.',
    detonateEffect: 'DET_HAND_BURN', detonateLabel: 'Detonate: Rivals take Rift Burn; Crown draws 1 card.',
    flavor: 'Knowledge is power; plagiarism is faster.'
  },
  {
    id: 'S05', pack: 'Eldritch Void', name: 'Chasm of Crawling Chaos', art: 'assets/art/S05.png',
    heatLimit: 3, crownPerk: 'CROWN_STRIKE_2', crownPerkLabel: 'Crown: +2 Strike Power this turn.',
    detonateEffect: 'DET_BURN_ALL_2', detonateLabel: 'Detonate: Everyone takes 2 HP plus Rift Burn.',
    flavor: 'One crack splits the whole cosmos.'
  },
  {
    id: 'S06', pack: 'Eldritch Void', name: 'Star-Spawn Nursery', art: 'assets/art/S06.png',
    heatLimit: 4, crownPerk: 'CROWN_STRIKE_1', crownPerkLabel: 'Crown: +1 Strike Power and heal 1 HP.',
    detonateEffect: 'DET_WIPE_WEAK', detonateLabel: 'Detonate: Rivals lose 1 non-Boss Crew plus Rift Burn.',
    flavor: "Don't touch the glowing eggs."
  },
  {
    id: 'S07', pack: 'Derelict Mega-Station', name: 'Leaking Fusion Core', art: 'assets/art/S07.png',
    heatLimit: 3, crownPerk: 'CROWN_STRIKE_2', crownPerkLabel: 'Crown: +2 Strike Power this turn.',
    detonateEffect: 'DET_BURN_ALL_2', detonateLabel: 'Detonate: Fusion blast deals 2 HP plus Rift Burn to all.',
    flavor: 'Warning: containment integrity 4%.'
  },
  {
    id: 'S08', pack: 'Derelict Mega-Station', name: 'Airlock Bay 09', art: 'assets/art/S08.png',
    heatLimit: 3, crownPerk: 'CROWN_PURGE_1', crownPerkLabel: 'Crown: Clear 1 Curse from your Stable.',
    detonateEffect: 'DET_BOUNCE_CREW', detonateLabel: 'Detonate: Rivals bounce 1 Crew to hand plus Rift Burn.',
    flavor: 'In space nobody hears you rage-quit.'
  },
  {
    id: 'S09', pack: 'Derelict Mega-Station', name: 'Black-Market Medbay', art: 'assets/art/S09.png',
    heatLimit: 4, crownPerk: 'CROWN_HEAL_2', crownPerkLabel: 'Crown: Heal 2 HP.',
    detonateEffect: 'DET_CLEAR_CURSES', detonateLabel: 'Detonate: Clear all Curses; rivals take 2 HP per Curse.',
    flavor: 'Side effects include sudden bankruptcy.'
  },
  {
    id: 'S10', pack: 'Derelict Mega-Station', name: 'Cryo-Vault Zeta', art: 'assets/art/S10.png',
    heatLimit: 4, crownPerk: 'CROWN_HEAL_1', crownPerkLabel: 'Crown: Heal 1 HP and draw 1 Shared card.',
    detonateEffect: 'DET_BURN_2', detonateLabel: 'Detonate: Cryo shatter deals 2 HP plus Rift Burn to rivals.',
    flavor: 'Freshly thawed and furiously armed.'
  },
  {
    id: 'S11', pack: 'Derelict Mega-Station', name: 'Orbital Targeting Array', art: 'assets/art/S11.png',
    heatLimit: 3, crownPerk: 'CROWN_SNIPE_2', crownPerkLabel: 'Crown: Deal 2 HP to highest-HP rival.',
    detonateEffect: 'DET_SNIPE_3', detonateLabel: 'Detonate: Highest-HP rival takes 3 HP plus Rift Burn.',
    flavor: 'Smile for the orbital laser.'
  },
  {
    id: 'S12', pack: 'Derelict Mega-Station', name: 'Gravity Well Hub', art: 'assets/art/S12.png',
    heatLimit: 4, crownPerk: 'CROWN_STRIKE_2', crownPerkLabel: 'Crown: +2 Strike Power this turn.',
    detonateEffect: 'DET_PULL_CREW', detonateLabel: 'Detonate: Rivals take Rift Burn; Crown heals 2 HP.',
    flavor: 'Everything falls inward eventually.'
  }
];
