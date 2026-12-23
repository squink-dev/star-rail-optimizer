import {
  Stats,
  type StatsValues,
} from 'lib/constants/constants'
import type { SetPreference } from 'lib/sets/recommendations/setPreferences'
import type { CharacterId } from 'types/character'

export type PrydwenBuild = SetPreference & {
  slug: string,
  // Last updated date shown on the guide
  updated: string,
  // Sets the guide lists as specialist: only good in certain teams, so they are offered but never picked by default
  specialist?: SetPreference,
  // An empty list means the guide accepts any main stat
  mainStats: Record<'mainBody' | 'mainFeet' | 'mainPlanarSphere' | 'mainLinkRope', StatsValues[]>,
}

/**
 * Relic sets and main stats listed on each character's Prydwen guide, read on 2026-12-23. Names only.
 * "X + Flex" rows are stored as two-piece options. Sets from the "Specialist" tables are kept apart.
 * Buffed variants use the entry of the base id.
 * Source: https://www.prydwen.gg/star-rail/characters/<slug>
 */
export const PRYDWEN_BUILDS: Partial<Record<CharacterId, PrydwenBuild>> = {
  // Acheron
  '1308': {
    slug: 'acheron',
    updated: '2026-11-28',
    fourPiece: [
      'Eagle of Twilight Line',
      'Pioneer Diver of Dead Waters',
    ],
    twoPiece: [],
    ornaments: [
      'Izumo Gensei and Takama Divine Realm',
      'Inert Salsotto',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
      ],
      mainFeet: [
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.ATK_P,
        Stats.Lightning_DMG,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Aglaea
  '1402': {
    slug: 'aglaea',
    updated: '2026-05-31',
    fourPiece: [
      'Hero of Triumphant Song',
      'Musketeer of Wild Wheat',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'Band of Sizzling Thunder',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
      'Hero of Triumphant Song',
    ],
    ornaments: [
      'The Wondrous BananAmusement Park',
      'Rutilant Arena',
      'Firmament Frontline: Glamoth',
      'Arcadia of Woven Dreams',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.ATK_P,
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Lightning_DMG,
      ],
      mainLinkRope: [
        Stats.ERR,
        Stats.ATK_P,
      ],
    },
  },
  // Aeon ★ Aha
  '1511': {
    slug: 'aha',
    updated: '2026-12-23',
    fourPiece: [
      'Dreamlit Actor',
      'Diviner of Distant Reach',
    ],
    twoPiece: [],
    ornaments: [
      'God\'s Moment of Joy',
      'Broken Keel',
    ],
    specialist: {
      fourPiece: [
        'Ever-Glorious Magical Girl',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
    },
  },
  // Anaxa
  '1405': {
    slug: 'anaxa',
    updated: '2026-05-31',
    fourPiece: [
      'As Navigator Isee Sees It',
      'Wavestrider Captain',
      'Genius of Brilliant Stars',
      'Scholar Lost in Erudition',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'Pioneer Diver of Dead Waters',
      'Eagle of Twilight Line',
      'Prisoner in Deep Confinement',
      'Musketeer of Wild Wheat',
      'Hero of Triumphant Song',
      'Sacerdos\' Relived Ordeal',
      'Messenger Traversing Hackerspace',
    ],
    ornaments: [
      'Izumo Gensei and Takama Divine Realm',
      'Rutilant Arena',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
        'Divine-Querying Master Smith',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.ATK_P,
        Stats.Wind_DMG,
      ],
      mainLinkRope: [
        Stats.ATK_P,
        Stats.ERR,
      ],
    },
  },
  // Archer
  '1015': {
    slug: 'archer',
    updated: '2026-05-31',
    fourPiece: [
      'As Navigator Isee Sees It',
      'Genius of Brilliant Stars',
      'Poet of Mourning Collapse',
      'Wavestrider Captain',
      'Scholar Lost in Erudition',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'Poet of Mourning Collapse',
      'Genius of Brilliant Stars',
      'Wavestrider Captain',
    ],
    ornaments: [
      'Tengoku@Livestream',
      'Rutilant Arena',
      'Inert Salsotto',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
      ],
      mainFeet: [
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.ATK_P,
        Stats.Quantum_DMG,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Argenti
  '1302': {
    slug: 'argenti',
    updated: '2026-05-31',
    fourPiece: [
      'Scholar Lost in Erudition',
      'Champion of Streetwise Boxing',
      'Eagle of Twilight Line',
    ],
    twoPiece: [],
    ornaments: [
      'Inert Salsotto',
      'Sigonia, the Unclaimed Desolation',
      'Firmament Frontline: Glamoth',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.ATK_P,
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Physical_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Arlan
  '1008': {
    slug: 'arlan',
    updated: '2026-05-31',
    fourPiece: [
      'Scholar Lost in Erudition',
      'Band of Sizzling Thunder',
      'Longevous Disciple',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'Band of Sizzling Thunder',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
      'Pioneer Diver of Dead Waters',
    ],
    ornaments: [
      'Rutilant Arena',
      'Firmament Frontline: Glamoth',
      'Space Sealing Station',
      'Inert Salsotto',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Lightning_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Ashveil
  '1504': {
    slug: 'ashveil',
    updated: '2026-09-10',
    fourPiece: [
      'The Ashblazing Grand Duke',
      'Pioneer Diver of Dead Waters',
    ],
    twoPiece: [],
    ornaments: [
      'City of Converging Stars',
      'Duran, Dynasty of Running Wolves',
      'The Wondrous BananAmusement Park',
      'Inert Salsotto',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
      ],
      mainFeet: [
        Stats.ATK_P,
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Lightning_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
        Stats.ERR,
      ],
    },
  },
  // Asta
  '1009': {
    slug: 'asta',
    updated: '2026-05-31',
    fourPiece: [
      'Messenger Traversing Hackerspace',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Sprightly Vonwacq',
      'Fleet of the Ageless',
      'Broken Keel',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
        'Watchmaker, Master of Dream Machinations',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Fire_DMG,
        Stats.HP_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Astra Yao
  '1515': {
    slug: 'astra-yao',
    updated: '2026-12-23',
    fourPiece: [
      'The Edacious Heretic',
    ],
    twoPiece: [
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
      'Hero of Triumphant Song',
    ],
    ornaments: [
      'Lushaka, the Sunken Seas',
      'Sprightly Vonwacq',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.ATK_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Aventurine
  '1304': {
    slug: 'aventurine',
    updated: '2026-05-31',
    fourPiece: [
      'Self-Enshrouded Recluse',
      'Knight of Purity Palace',
    ],
    twoPiece: [
      'Knight of Purity Palace',
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Pioneer Diver of Dead Waters',
      'Scholar Lost in Erudition',
      'Wastelander of Banditry Desert',
    ],
    ornaments: [
      'Broken Keel',
      'Fleet of the Ageless',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [
        'Pioneer Diver of Dead Waters',
      ],
      twoPiece: [],
      ornaments: [
        'Inert Salsotto',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.DEF_P,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.DEF_P,
      ],
      mainPlanarSphere: [
        Stats.DEF_P,
        Stats.Imaginary_DMG,
      ],
      mainLinkRope: [
        Stats.DEF_P,
      ],
    },
  },
  // Aventurine • Waveflair
  '1513': {
    slug: 'aventurine-waveflair',
    updated: '2026-09-28',
    fourPiece: [
      'Ever-Glorious Magical Girl',
      'Genius of Brilliant Stars',
    ],
    twoPiece: [],
    ornaments: [
      'Punklorde Stage Zero',
      'Duran, Dynasty of Running Wolves',
    ],
    specialist: {
      fourPiece: [
        'Diviner of Distant Reach',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Bailu
  '1211': {
    slug: 'bailu',
    updated: '2026-05-31',
    fourPiece: [
      'Warrior Goddess of Sun and Thunder',
      'Messenger Traversing Hackerspace',
      'Passerby of Wandering Cloud',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Passerby of Wandering Cloud',
      'Longevous Disciple',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Fleet of the Ageless',
      'Broken Keel',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
      'Giant Tree of Rapt Brooding',
    ],
    mainStats: {
      mainBody: [
        Stats.OHB,
        Stats.HP_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Black Swan
  '1307': {
    slug: 'black-swan',
    updated: '2026-05-31',
    fourPiece: [
      'Prisoner in Deep Confinement',
    ],
    twoPiece: [
      'Pioneer Diver of Dead Waters',
      'Musketeer of Wild Wheat',
      'Hero of Triumphant Song',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Revelry by the Sea',
      'Pan-Cosmic Commercial Enterprise',
    ],
    mainStats: {
      mainBody: [
        Stats.EHR,
      ],
      mainFeet: [
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Wind_DMG,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Blade
  '1205': {
    slug: 'blade',
    updated: '2026-05-31',
    fourPiece: [
      'Longevous Disciple',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'Wavestrider Captain',
      'Eagle of Twilight Line',
      'Longevous Disciple',
    ],
    ornaments: [
      'Bone Collection\'s Serene Demesne',
      'Inert Salsotto',
      'Rutilant Arena',
    ],
    mainStats: {
      mainBody: [
        Stats.CD,
        Stats.CR,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.HP_P,
      ],
      mainPlanarSphere: [
        Stats.Wind_DMG,
        Stats.HP_P,
      ],
      mainLinkRope: [
        Stats.HP_P,
      ],
    },
  },
  // Mortenax Blade
  '1507': {
    slug: 'blade-mortenax',
    updated: '2026-07-15',
    fourPiece: [
      'Divine-Querying Master Smith',
      'Eagle of Twilight Line',
      'Longevous Disciple',
    ],
    twoPiece: [],
    ornaments: [
      'Sprightly Vonwacq',
      'Bone Collection\'s Serene Demesne',
      'Lushaka, the Sunken Seas',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.EHR,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.Fire_DMG,
      ],
      mainLinkRope: [
        Stats.ERR,
        Stats.HP_P,
      ],
    },
  },
  // Boothill
  '1315': {
    slug: 'boothill',
    updated: '2026-05-31',
    fourPiece: [
      'Iron Cavalry Against the Scourge',
      'Thief of Shooting Meteor',
      'Eagle of Twilight Line',
    ],
    twoPiece: [
      'Iron Cavalry Against the Scourge',
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
      'Thief of Shooting Meteor',
    ],
    ornaments: [
      'Talia: Kingdom of Banditry',
      'Forge of the Kalpagni Lantern',
    ],
    mainStats: {
      mainBody: [],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [],
      mainLinkRope: [
        Stats.BE,
      ],
    },
  },
  // Bronya
  '1101': {
    slug: 'bronya',
    updated: '2026-05-31',
    fourPiece: [
      'Sacerdos\' Relived Ordeal',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Broken Keel',
      'Fleet of the Ageless',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [
        'Messenger Traversing Hackerspace',
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [
        'Sprightly Vonwacq',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Castorice
  '1407': {
    slug: 'castorice',
    updated: '2026-05-31',
    fourPiece: [
      'Poet of Mourning Collapse',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'Longevous Disciple',
      'Genius of Brilliant Stars',
      'Poet of Mourning Collapse',
    ],
    ornaments: [
      'Bone Collection\'s Serene Demesne',
      'Arcadia of Woven Dreams',
      'The Wondrous BananAmusement Park',
    ],
    mainStats: {
      mainBody: [
        Stats.CD,
        Stats.HP_P,
      ],
      mainFeet: [
        Stats.HP_P,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.Quantum_DMG,
      ],
      mainLinkRope: [
        Stats.HP_P,
      ],
    },
  },
  // Cerydra
  '1412': {
    slug: 'cerydra',
    updated: '2026-06-04',
    fourPiece: [
      'Sacerdos\' Relived Ordeal',
    ],
    twoPiece: [
      'Sacerdos\' Relived Ordeal',
      'Messenger Traversing Hackerspace',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
      'Prisoner in Deep Confinement',
      'Musketeer of Wild Wheat',
    ],
    ornaments: [
      'Lushaka, the Sunken Seas',
      'Penacony, Land of the Dreams',
      'Broken Keel',
      'Fleet of the Ageless',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.ATK_P,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ERR,
        Stats.ATK_P,
      ],
    },
  },
  // Cipher
  '1406': {
    slug: 'cipher',
    updated: '2026-05-31',
    fourPiece: [
      'Pioneer Diver of Dead Waters',
      'Genius of Brilliant Stars',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Lushaka, the Sunken Seas',
      'Penacony, Land of the Dreams',
      'Fleet of the Ageless',
      'Firmament Frontline: Glamoth',
      'Izumo Gensei and Takama Divine Realm',
      'Inert Salsotto',
    ],
    mainStats: {
      mainBody: [
        Stats.EHR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Quantum_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ERR,
        Stats.ATK_P,
      ],
    },
  },
  // Clara
  '1107': {
    slug: 'clara',
    updated: '2026-05-31',
    fourPiece: [
      'Poet of Mourning Collapse',
      'Champion of Streetwise Boxing',
      'Longevous Disciple',
    ],
    twoPiece: [
      'Champion of Streetwise Boxing',
      'The Ashblazing Grand Duke',
      'Scholar Lost in Erudition',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Duran, Dynasty of Running Wolves',
      'Inert Salsotto',
      'Rutilant Arena',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Physical_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Cyrene
  '1415': {
    slug: 'cyrene',
    updated: '2026-05-31',
    fourPiece: [
      'World-Remaking Deliverer',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Sprightly Vonwacq',
      'Amphoreus, The Eternal Land',
    ],
    mainStats: {
      mainBody: [
        Stats.HP_P,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.Ice_DMG,
      ],
      mainLinkRope: [
        Stats.HP_P,
      ],
    },
  },
  // Dan Heng
  '1002': {
    slug: 'dan-heng',
    updated: '2026-05-31',
    fourPiece: [
      'Pioneer Diver of Dead Waters',
      'Scholar Lost in Erudition',
    ],
    twoPiece: [
      'Pioneer Diver of Dead Waters',
      'Eagle of Twilight Line',
      'Scholar Lost in Erudition',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Rutilant Arena',
      'Firmament Frontline: Glamoth',
      'Space Sealing Station',
      'Inert Salsotto',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Wind_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Dan Heng • Permansor Terrae
  '1414': {
    slug: 'dan-heng-permansor-terrae',
    updated: '2026-05-31',
    fourPiece: [
      'Self-Enshrouded Recluse',
    ],
    twoPiece: [
      'Self-Enshrouded Recluse',
      'Warrior Goddess of Sun and Thunder',
      'Sacerdos\' Relived Ordeal',
      'Messenger Traversing Hackerspace',
      'Musketeer of Wild Wheat',
      'Hero of Triumphant Song',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Lushaka, the Sunken Seas',
      'City of Converging Stars',
      'Penacony, Land of the Dreams',
      'Broken Keel',
      'Fleet of the Ageless',
    ],
    specialist: {
      fourPiece: [
        'Warrior Goddess of Sun and Thunder',
        'Sacerdos\' Relived Ordeal',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.ATK_P,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Dr. Ratio
  '1305': {
    slug: 'dr-ratio',
    updated: '2026-05-31',
    fourPiece: [
      'Pioneer Diver of Dead Waters',
      'Wastelander of Banditry Desert',
    ],
    twoPiece: [
      'The Ashblazing Grand Duke',
      'Pioneer Diver of Dead Waters',
      'Scholar Lost in Erudition',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
      'Wastelander of Banditry Desert',
    ],
    ornaments: [
      'Duran, Dynasty of Running Wolves',
      'Izumo Gensei and Takama Divine Realm',
      'Firmament Frontline: Glamoth',
      'Inert Salsotto',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Imaginary_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Ellen
  '1514': {
    slug: 'ellen',
    updated: '2026-12-23',
    fourPiece: [
      'The Edacious Heretic',
      'Poet of Mourning Collapse',
      'Musketeer of Wild Wheat',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'World-Remaking Deliverer',
      'Ever-Glorious Magical Girl',
      'Wavestrider Captain',
    ],
    ornaments: [
      'The Wondrous BananAmusement Park',
      'Rutilant Arena',
      'City of Converging Stars',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Ice_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ERR,
        Stats.ATK_P,
      ],
    },
  },
  // Evanescia
  '1505': {
    slug: 'evanescia',
    updated: '2026-06-24',
    fourPiece: [
      'Ever-Glorious Magical Girl',
    ],
    twoPiece: [],
    ornaments: [
      'Punklorde Stage Zero',
    ],
    mainStats: {
      mainBody: [
        Stats.CD,
      ],
      mainFeet: [],
      mainPlanarSphere: [],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Feixiao
  '1220': {
    slug: 'feixiao',
    updated: '2026-05-31',
    fourPiece: [
      'The Wind-Soaring Valorous',
      'The Ashblazing Grand Duke',
    ],
    twoPiece: [
      'The Ashblazing Grand Duke',
      'Pioneer Diver of Dead Waters',
      'Scholar Lost in Erudition',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
      'Eagle of Twilight Line',
    ],
    ornaments: [
      'Duran, Dynasty of Running Wolves',
      'Izumo Gensei and Takama Divine Realm',
      'Inert Salsotto',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.ATK_P,
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Wind_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Firefly
  '1310': {
    slug: 'firefly',
    updated: '2026-05-31',
    fourPiece: [
      'Iron Cavalry Against the Scourge',
      'Thief of Shooting Meteor',
    ],
    twoPiece: [],
    ornaments: [
      'Forge of the Kalpagni Lantern',
      'Talia: Kingdom of Banditry',
    ],
    mainStats: {
      mainBody: [
        Stats.ATK_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.BE,
      ],
    },
  },
  // Fu Xuan
  '1208': {
    slug: 'fu-xuan',
    updated: '2026-05-31',
    fourPiece: [
      'Warrior Goddess of Sun and Thunder',
    ],
    twoPiece: [
      'Longevous Disciple',
      'Guard of Wuthering Snow',
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
    ],
    ornaments: [
      'Broken Keel',
      'Fleet of the Ageless',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [
        'Longevous Disciple',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.HP_P,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Gallagher
  '1301': {
    slug: 'gallagher',
    updated: '2026-05-31',
    fourPiece: [
      'Warrior Goddess of Sun and Thunder',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Watchmaker, Master of Dream Machinations',
      'Iron Cavalry Against the Scourge',
      'Thief of Shooting Meteor',
      'Passerby of Wandering Cloud',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Forge of the Kalpagni Lantern',
      'Talia: Kingdom of Banditry',
    ],
    specialist: {
      fourPiece: [
        'Iron Cavalry Against the Scourge',
        'Thief of Shooting Meteor',
      ],
      twoPiece: [],
      ornaments: [
        'Fleet of the Ageless',
        'Broken Keel',
        'Penacony, Land of the Dreams',
        'Lushaka, the Sunken Seas',
        'Giant Tree of Rapt Brooding',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.OHB,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Gepard
  '1104': {
    slug: 'gepard',
    updated: '2026-05-31',
    fourPiece: [
      'Self-Enshrouded Recluse',
      'Knight of Purity Palace',
    ],
    twoPiece: [
      'Knight of Purity Palace',
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Broken Keel',
      'Fleet of the Ageless',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [],
      twoPiece: [],
      ornaments: [
        'Belobog of the Architects',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.DEF_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Gilgamesh
  '1509': {
    slug: 'gilgamesh',
    updated: '2026-08-26',
    fourPiece: [
      'Genius of Brilliant Stars',
      'The Ashblazing Grand Duke',
      'Scholar Lost in Erudition',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'World-Remaking Deliverer',
      'Ever-Glorious Magical Girl',
      'Wavestrider Captain',
    ],
    ornaments: [
      'Cosmic Life Sciences Institute',
      'City of Converging Stars',
      'Izumo Gensei and Takama Divine Realm',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
      ],
      mainFeet: [
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Lightning_DMG,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Guinaifen
  '1210': {
    slug: 'guinaifen',
    updated: '2026-05-31',
    fourPiece: [],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Pioneer Diver of Dead Waters',
      'Firesmith of Lava-Forging',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Fleet of the Ageless',
      'Broken Keel',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [
        'Prisoner in Deep Confinement',
        'Iron Cavalry Against the Scourge',
      ],
      twoPiece: [],
      ornaments: [
        'Firmament Frontline: Glamoth',
        'Forge of the Kalpagni Lantern',
        'Sprightly Vonwacq',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.ATK_P,
        Stats.EHR,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Fire_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Hanya
  '1215': {
    slug: 'hanya',
    updated: '2026-05-31',
    fourPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Broken Keel',
      'Fleet of the Ageless',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [
        'Sprightly Vonwacq',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Herta
  '1013': {
    slug: 'herta',
    updated: '2026-05-31',
    fourPiece: [
      'The Ashblazing Grand Duke',
      'Scholar Lost in Erudition',
      'Hunter of Glacial Forest',
    ],
    twoPiece: [
      'Hunter of Glacial Forest',
      'Scholar Lost in Erudition',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
      'Pioneer Diver of Dead Waters',
    ],
    ornaments: [
      'Sigonia, the Unclaimed Desolation',
      'Duran, Dynasty of Running Wolves',
      'Inert Salsotto',
      'Rutilant Arena',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.ATK_P,
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Ice_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Himeko
  '1003': {
    slug: 'himeko',
    updated: '2026-05-31',
    fourPiece: [
      'The Ashblazing Grand Duke',
      'Firesmith of Lava-Forging',
    ],
    twoPiece: [
      'The Ashblazing Grand Duke',
      'Pioneer Diver of Dead Waters',
      'Scholar Lost in Erudition',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
      'Firesmith of Lava-Forging',
    ],
    ornaments: [
      'Sigonia, the Unclaimed Desolation',
      'Duran, Dynasty of Running Wolves',
      'Inert Salsotto',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Fire_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Himeko • Nova
  '1510': {
    slug: 'himeko-nova',
    updated: '2026-07-24',
    fourPiece: [
      'As Navigator Isee Sees It',
      'Scholar Lost in Erudition',
      'Wavestrider Captain',
    ],
    twoPiece: [],
    ornaments: [
      'Fallen Star Anchorage',
      'The Wondrous BananAmusement Park',
      'Rutilant Arena',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.ATK_P,
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.ATK_P,
        Stats.Fire_DMG,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Hook
  '1109': {
    slug: 'hook',
    updated: '2026-05-31',
    fourPiece: [
      'Pioneer Diver of Dead Waters',
      'Scholar Lost in Erudition',
      'Firesmith of Lava-Forging',
    ],
    twoPiece: [
      'Pioneer Diver of Dead Waters',
      'Firesmith of Lava-Forging',
      'Scholar Lost in Erudition',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Firmament Frontline: Glamoth',
      'Rutilant Arena',
      'Space Sealing Station',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Fire_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Huohuo
  '1217': {
    slug: 'huohuo',
    updated: '2026-05-31',
    fourPiece: [
      'Warrior Goddess of Sun and Thunder',
      'Messenger Traversing Hackerspace',
      'Passerby of Wandering Cloud',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Lushaka, the Sunken Seas',
      'Broken Keel',
      'Fleet of the Ageless',
      'Sprightly Vonwacq',
      'Giant Tree of Rapt Brooding',
    ],
    mainStats: {
      mainBody: [
        Stats.OHB,
        Stats.HP_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Hyacine
  '1409': {
    slug: 'hyacine',
    updated: '2026-05-31',
    fourPiece: [
      'Warrior Goddess of Sun and Thunder',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Giant Tree of Rapt Brooding',
      'Amphoreus, The Eternal Land',
    ],
    mainStats: {
      mainBody: [
        Stats.OHB,
        Stats.HP_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Hysilens
  '1410': {
    slug: 'hysilens',
    updated: '2026-05-31',
    fourPiece: [
      'Prisoner in Deep Confinement',
      'Champion of Streetwise Boxing',
    ],
    twoPiece: [
      'Pioneer Diver of Dead Waters',
      'Musketeer of Wild Wheat',
      'Hero of Triumphant Song',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
      'Champion of Streetwise Boxing',
    ],
    ornaments: [
      'Revelry by the Sea',
      'Pan-Cosmic Commercial Enterprise',
      'Firmament Frontline: Glamoth',
      'Space Sealing Station',
    ],
    mainStats: {
      mainBody: [
        Stats.EHR,
        Stats.ATK_P,
      ],
      mainFeet: [
        Stats.ATK_P,
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Physical_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
        Stats.ERR,
      ],
    },
  },
  // Dan Heng • Imbibitor Lunae
  '1213': {
    slug: 'imbibitor-lunae',
    updated: '2026-11-11',
    fourPiece: [
      'The Edacious Heretic',
      'Poet of Mourning Collapse',
    ],
    twoPiece: [],
    ornaments: [
      'Tengoku@Livestream',
      'Rutilant Arena',
    ],
    mainStats: {
      mainBody: [
        Stats.CD,
        Stats.CR,
      ],
      mainFeet: [
        Stats.ATK_P,
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Imaginary_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Jade
  '1314': {
    slug: 'jade',
    updated: '2026-05-31',
    fourPiece: [
      'Poet of Mourning Collapse',
      'Genius of Brilliant Stars',
      'The Ashblazing Grand Duke',
      'The Wind-Soaring Valorous',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'The Ashblazing Grand Duke',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
      'Genius of Brilliant Stars',
    ],
    ornaments: [
      'Izumo Gensei and Takama Divine Realm',
      'Sigonia, the Unclaimed Desolation',
      'Duran, Dynasty of Running Wolves',
      'Inert Salsotto',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Quantum_DMG,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Jiaoqiu
  '1218': {
    slug: 'jiaoqiu',
    updated: '2026-05-31',
    fourPiece: [
      'Eagle of Twilight Line',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Pioneer Diver of Dead Waters',
      'Firesmith of Lava-Forging',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Sprightly Vonwacq',
      'Fleet of the Ageless',
      'Broken Keel',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [
        'Prisoner in Deep Confinement',
      ],
      twoPiece: [],
      ornaments: [
        'Pan-Cosmic Commercial Enterprise',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.EHR,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Fire_DMG,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Jing Yuan
  '1204': {
    slug: 'jing-yuan',
    updated: '2026-11-11',
    fourPiece: [
      'The Ashblazing Grand Duke',
    ],
    twoPiece: [],
    ornaments: [
      'The Wondrous BananAmusement Park',
      'Inert Salsotto',
    ],
    specialist: {
      fourPiece: [
        'Poet of Mourning Collapse',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Lightning_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Jingliu
  '1212': {
    slug: 'jingliu',
    updated: '2026-09-29',
    fourPiece: [
      'Scholar Lost in Erudition',
      'Longevous Disciple',
      'Hunter of Glacial Forest',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'Hunter of Glacial Forest',
      'Longevous Disciple',
    ],
    ornaments: [
      'Bone Collection\'s Serene Demesne',
      'Rutilant Arena',
      'Inert Salsotto',
    ],
    specialist: {
      fourPiece: [
        'Genius of Brilliant Stars',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.HP_P,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.HP_P,
      ],
      mainPlanarSphere: [
        Stats.Ice_DMG,
        Stats.HP_P,
      ],
      mainLinkRope: [
        Stats.HP_P,
      ],
    },
  },
  // Kafka
  '1005': {
    slug: 'kafka',
    updated: '2026-05-31',
    fourPiece: [
      'Eagle of Twilight Line',
    ],
    twoPiece: [
      'Sacerdos\' Relived Ordeal',
      'Warrior Goddess of Sun and Thunder',
      'Messenger Traversing Hackerspace',
      'Pioneer Diver of Dead Waters',
      'Band of Sizzling Thunder',
    ],
    ornaments: [
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [
        'Prisoner in Deep Confinement',
      ],
      twoPiece: [],
      ornaments: [
        'Revelry by the Sea',
        'Firmament Frontline: Glamoth',
        'Pan-Cosmic Commercial Enterprise',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.EHR,
        Stats.ATK_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Lightning_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ERR,
        Stats.ATK_P,
      ],
    },
  },
  // Lingsha
  '1222': {
    slug: 'lingsha',
    updated: '2026-05-31',
    fourPiece: [
      'Iron Cavalry Against the Scourge',
      'Warrior Goddess of Sun and Thunder',
    ],
    twoPiece: [
      'Thief of Shooting Meteor',
      'Watchmaker, Master of Dream Machinations',
      'Iron Cavalry Against the Scourge',
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Passerby of Wandering Cloud',
    ],
    ornaments: [
      'Subspace ASC Center',
      'Forge of the Kalpagni Lantern',
    ],
    specialist: {
      fourPiece: [
        'Passerby of Wandering Cloud',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.OHB,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ERR,
        Stats.BE,
      ],
    },
  },
  // Luka
  '1111': {
    slug: 'luka',
    updated: '2026-05-31',
    fourPiece: [
      'Prisoner in Deep Confinement',
      'Thief of Shooting Meteor',
      'Champion of Streetwise Boxing',
    ],
    twoPiece: [
      'Prisoner in Deep Confinement',
      'Pioneer Diver of Dead Waters',
    ],
    ornaments: [
      'Revelry by the Sea',
      'Talia: Kingdom of Banditry',
      'Firmament Frontline: Glamoth',
      'Pan-Cosmic Commercial Enterprise',
      'Space Sealing Station',
    ],
    mainStats: {
      mainBody: [
        Stats.EHR,
        Stats.ATK_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Physical_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.BE,
        Stats.ATK_P,
      ],
    },
  },
  // Luocha
  '1203': {
    slug: 'luocha',
    updated: '2026-05-31',
    fourPiece: [
      'Warrior Goddess of Sun and Thunder',
      'Musketeer of Wild Wheat',
      'Passerby of Wandering Cloud',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Passerby of Wandering Cloud',
      'Sacerdos\' Relived Ordeal',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Broken Keel',
      'Fleet of the Ageless',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
      'Giant Tree of Rapt Brooding',
    ],
    mainStats: {
      mainBody: [
        Stats.OHB,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Lynx
  '1110': {
    slug: 'lynx',
    updated: '2026-05-31',
    fourPiece: [
      'Warrior Goddess of Sun and Thunder',
      'Messenger Traversing Hackerspace',
      'Passerby of Wandering Cloud',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Passerby of Wandering Cloud',
      'Sacerdos\' Relived Ordeal',
      'Longevous Disciple',
    ],
    ornaments: [
      'Fleet of the Ageless',
      'Broken Keel',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
      'Giant Tree of Rapt Brooding',
    ],
    specialist: {
      fourPiece: [
        'Sacerdos\' Relived Ordeal',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.OHB,
        Stats.HP_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // March 7th
  '1001': {
    slug: 'march-7th',
    updated: '2026-05-31',
    fourPiece: [
      'Self-Enshrouded Recluse',
      'Knight of Purity Palace',
    ],
    twoPiece: [
      'Knight of Purity Palace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Broken Keel',
      'Fleet of the Ageless',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
      'Belobog of the Architects',
    ],
    specialist: {
      fourPiece: [],
      twoPiece: [],
      ornaments: [
        'Space Sealing Station',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.EHR,
        Stats.DEF_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.ERR,
        Stats.DEF_P,
      ],
    },
  },
  // Evernight
  '1413': {
    slug: 'march-7th-evernight',
    updated: '2026-05-31',
    fourPiece: [
      'World-Remaking Deliverer',
    ],
    twoPiece: [
      'World-Remaking Deliverer',
      'Scholar Lost in Erudition',
      'Longevous Disciple',
      'Hunter of Glacial Forest',
    ],
    ornaments: [
      'Bone Collection\'s Serene Demesne',
      'Arcadia of Woven Dreams',
    ],
    mainStats: {
      mainBody: [
        Stats.CD,
      ],
      mainFeet: [
        Stats.HP_P,
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Ice_DMG,
        Stats.HP_P,
      ],
      mainLinkRope: [
        Stats.HP_P,
        Stats.ERR,
      ],
    },
  },
  // March 7th
  '1224': {
    slug: 'march-7th-swordmaster',
    updated: '2026-05-31',
    fourPiece: [
      'Musketeer of Wild Wheat',
      'Wastelander of Banditry Desert',
    ],
    twoPiece: [
      'Wastelander of Banditry Desert',
      'Pioneer Diver of Dead Waters',
      'Scholar Lost in Erudition',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Rutilant Arena',
      'Izumo Gensei and Takama Divine Realm',
      'Firmament Frontline: Glamoth',
    ],
    specialist: {
      fourPiece: [
        'Iron Cavalry Against the Scourge',
      ],
      twoPiece: [],
      ornaments: [
        'Forge of the Kalpagni Lantern',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Imaginary_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Misha
  '1312': {
    slug: 'misha',
    updated: '2026-05-31',
    fourPiece: [
      'Scholar Lost in Erudition',
      'Hunter of Glacial Forest',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'Pioneer Diver of Dead Waters',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
      'Hunter of Glacial Forest',
    ],
    ornaments: [
      'Firmament Frontline: Glamoth',
      'Rutilant Arena',
      'Inert Salsotto',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Ice_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Moze
  '1223': {
    slug: 'moze',
    updated: '2026-05-31',
    fourPiece: [
      'Pioneer Diver of Dead Waters',
      'The Ashblazing Grand Duke',
    ],
    twoPiece: [
      'The Ashblazing Grand Duke',
      'Pioneer Diver of Dead Waters',
      'Scholar Lost in Erudition',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Duran, Dynasty of Running Wolves',
      'Izumo Gensei and Takama Divine Realm',
      'Inert Salsotto',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [
        'Lushaka, the Sunken Seas',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Lightning_DMG,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Mydei
  '1404': {
    slug: 'mydei',
    updated: '2026-05-31',
    fourPiece: [
      'Scholar Lost in Erudition',
      'Longevous Disciple',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'Longevous Disciple',
      'Wastelander of Banditry Desert',
      'Pioneer Diver of Dead Waters',
    ],
    ornaments: [
      'Bone Collection\'s Serene Demesne',
      'Rutilant Arena',
    ],
    mainStats: {
      mainBody: [
        Stats.HP_P,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.HP_P,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.Imaginary_DMG,
      ],
      mainLinkRope: [
        Stats.HP_P,
      ],
    },
  },
  // Natasha
  '1105': {
    slug: 'natasha',
    updated: '2026-05-31',
    fourPiece: [
      'Warrior Goddess of Sun and Thunder',
      'Messenger Traversing Hackerspace',
      'Passerby of Wandering Cloud',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Passerby of Wandering Cloud',
      'Sacerdos\' Relived Ordeal',
      'Longevous Disciple',
    ],
    ornaments: [
      'Fleet of the Ageless',
      'Broken Keel',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
      'Giant Tree of Rapt Brooding',
    ],
    mainStats: {
      mainBody: [
        Stats.OHB,
        Stats.HP_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Pearl
  '1503': {
    slug: 'pearl',
    updated: '2026-11-26',
    fourPiece: [
      'Dreamlit Actor',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    twoPiece: [
      'Dreamlit Actor',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Broken Keel',
      'Sprightly Vonwacq',
      'God\'s Moment of Joy',
      'City of Converging Stars',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.OHB,
        Stats.DEF_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Pela
  '1106': {
    slug: 'pela',
    updated: '2026-05-31',
    fourPiece: [
      'Eagle of Twilight Line',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Broken Keel',
      'Fleet of the Ageless',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [],
      twoPiece: [],
      ornaments: [
        'Sprightly Vonwacq',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.EHR,
        Stats.HP_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Phainon
  '1408': {
    slug: 'phainon',
    updated: '2026-05-31',
    fourPiece: [
      'As Navigator Isee Sees It',
      'Wavestrider Captain',
      'Scholar Lost in Erudition',
      'Champion of Streetwise Boxing',
    ],
    twoPiece: [
      'Wavestrider Captain',
      'Scholar Lost in Erudition',
      'The Wind-Soaring Valorous',
      'Hero of Triumphant Song',
      'Musketeer of Wild Wheat',
      'Champion of Streetwise Boxing',
    ],
    ornaments: [
      'Arcadia of Woven Dreams',
      'Rutilant Arena',
    ],
    specialist: {
      fourPiece: [
        'Genius of Brilliant Stars',
        'Poet of Mourning Collapse',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Physical_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Qingque
  '1201': {
    slug: 'qingque',
    updated: '2026-05-31',
    fourPiece: [
      'Poet of Mourning Collapse',
      'Genius of Brilliant Stars',
      'The Edacious Heretic',
    ],
    twoPiece: [],
    ornaments: [
      'Rutilant Arena',
      'Tengoku@Livestream',
      'Firmament Frontline: Glamoth',
      'Inert Salsotto',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.ATK_P,
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Quantum_DMG,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Rappa
  '1317': {
    slug: 'rappa',
    updated: '2026-05-31',
    fourPiece: [
      'Iron Cavalry Against the Scourge',
      'Thief of Shooting Meteor',
      'Eagle of Twilight Line',
    ],
    twoPiece: [
      'Iron Cavalry Against the Scourge',
      'Thief of Shooting Meteor',
    ],
    ornaments: [
      'Talia: Kingdom of Banditry',
      'Forge of the Kalpagni Lantern',
    ],
    mainStats: {
      mainBody: [
        Stats.ATK_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.BE,
        Stats.ERR,
      ],
    },
  },
  // Rin Tohsaka
  '1508': {
    slug: 'rin-tohsaka',
    updated: '2026-08-26',
    fourPiece: [
      'Genius of Brilliant Stars',
      'The Ashblazing Grand Duke',
      'Scholar Lost in Erudition',
    ],
    twoPiece: [],
    ornaments: [
      'Penacony, Land of the Dreams',
      'City of Converging Stars',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [
        'Divine-Querying Master Smith',
      ],
      twoPiece: [],
      ornaments: [
        'Tengoku@Livestream',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Quantum_DMG,
      ],
      mainLinkRope: [
        Stats.ERR,
        Stats.ATK_P,
      ],
    },
  },
  // Robin
  '1309': {
    slug: 'robin',
    updated: '2026-05-31',
    fourPiece: [],
    twoPiece: [
      'Musketeer of Wild Wheat',
      'Sacerdos\' Relived Ordeal',
      'Messenger Traversing Hackerspace',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Sprightly Vonwacq',
      'Fleet of the Ageless',
      'Broken Keel',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
    ],
    mainStats: {
      mainBody: [
        Stats.ATK_P,
      ],
      mainFeet: [
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.ATK_P,
        Stats.Physical_DMG,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Robin • Summeretto
  '1512': {
    slug: 'robin-summeretto',
    updated: '2026-09-29',
    fourPiece: [
      'World-Remaking Deliverer',
      'Messenger Traversing Hackerspace',
    ],
    twoPiece: [],
    ornaments: [
      'Amphoreus, The Eternal Land',
      'Lushaka, the Sunken Seas',
      'Sprightly Vonwacq',
      'Fleet of the Ageless',
    ],
    mainStats: {
      mainBody: [
        Stats.HP_P,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.HP_P,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Ruan Mei
  '1303': {
    slug: 'ruan-mei',
    updated: '2026-05-31',
    fourPiece: [
      'Watchmaker, Master of Dream Machinations',
      'Messenger Traversing Hackerspace',
      'Thief of Shooting Meteor',
    ],
    twoPiece: [
      'Thief of Shooting Meteor',
      'Iron Cavalry Against the Scourge',
      'Watchmaker, Master of Dream Machinations',
      'Sacerdos\' Relived Ordeal',
      'Messenger Traversing Hackerspace',
    ],
    ornaments: [
      'Sprightly Vonwacq',
      'Subspace ASC Center',
      'Broken Keel',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [],
      twoPiece: [],
      ornaments: [
        'Talia: Kingdom of Banditry',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.ERR,
        Stats.BE,
      ],
    },
  },
  // Saber
  '1014': {
    slug: 'saber',
    updated: '2026-05-31',
    fourPiece: [
      'Wavestrider Captain',
      'Scholar Lost in Erudition',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'Wavestrider Captain',
      'Eagle of Twilight Line',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Cosmic Life Sciences Institute',
      'Izumo Gensei and Takama Divine Realm',
      'Inert Salsotto',
    ],
    mainStats: {
      mainBody: [
        Stats.CD,
        Stats.CR,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Wind_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Sampo
  '1108': {
    slug: 'sampo',
    updated: '2026-05-31',
    fourPiece: [
      'Prisoner in Deep Confinement',
    ],
    twoPiece: [
      'Eagle of Twilight Line',
      'Pioneer Diver of Dead Waters',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Revelry by the Sea',
      'Firmament Frontline: Glamoth',
      'Pan-Cosmic Commercial Enterprise',
      'Space Sealing Station',
    ],
    mainStats: {
      mainBody: [
        Stats.EHR,
        Stats.ATK_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Wind_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Seele
  '1102': {
    slug: 'seele',
    updated: '2026-05-31',
    fourPiece: [
      'As Navigator Isee Sees It',
      'Genius of Brilliant Stars',
      'Scholar Lost in Erudition',
    ],
    twoPiece: [],
    ornaments: [
      'Rutilant Arena',
      'Firmament Frontline: Glamoth',
      'The Wondrous BananAmusement Park',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Quantum_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Serval
  '1103': {
    slug: 'serval',
    updated: '2026-05-31',
    fourPiece: [
      'Pioneer Diver of Dead Waters',
      'Band of Sizzling Thunder',
      'Scholar Lost in Erudition',
    ],
    twoPiece: [
      'Pioneer Diver of Dead Waters',
      'Scholar Lost in Erudition',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
      'Band of Sizzling Thunder',
    ],
    ornaments: [
      'Firmament Frontline: Glamoth',
      'Space Sealing Station',
      'Rutilant Arena',
      'Inert Salsotto',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Lightning_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Silver Wolf
  '1006': {
    slug: 'silver-wolf',
    updated: '2026-05-31',
    fourPiece: [
      'Eagle of Twilight Line',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Lushaka, the Sunken Seas',
      'Penacony, Land of the Dreams',
      'Sprightly Vonwacq',
    ],
    specialist: {
      fourPiece: [
        'Genius of Brilliant Stars',
        'Pioneer Diver of Dead Waters',
        'Scholar Lost in Erudition',
      ],
      twoPiece: [],
      ornaments: [
        'Inert Salsotto',
        'Firmament Frontline: Glamoth',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.EHR,
        Stats.CR,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Quantum_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Silver Wolf LV.999
  '1506': {
    slug: 'silver-wolf-lv-999',
    updated: '2026-11-26',
    fourPiece: [
      'Ever-Glorious Magical Girl',
      'Diviner of Distant Reach',
    ],
    twoPiece: [],
    ornaments: [
      'Punklorde Stage Zero',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [],
      mainLinkRope: [],
    },
  },
  // Sparkle
  '1306': {
    slug: 'sparkle',
    updated: '2026-05-31',
    fourPiece: [
      'Sacerdos\' Relived Ordeal',
      'Eagle of Twilight Line',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Lushaka, the Sunken Seas',
      'Broken Keel',
      'Penacony, Land of the Dreams',
    ],
    mainStats: {
      mainBody: [
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Sparxie
  '1501': {
    slug: 'sparxie',
    updated: '2026-05-31',
    fourPiece: [
      'Ever-Glorious Magical Girl',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'World-Remaking Deliverer',
      'Wavestrider Captain',
      'Ever-Glorious Magical Girl',
    ],
    ornaments: [
      'Tengoku@Livestream',
      'The Wondrous BananAmusement Park',
      'Izumo Gensei and Takama Divine Realm',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
      ],
      mainFeet: [
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Sunday
  '1313': {
    slug: 'sunday',
    updated: '2026-05-31',
    fourPiece: [
      'Sacerdos\' Relived Ordeal',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Lushaka, the Sunken Seas',
      'Broken Keel',
      'Penacony, Land of the Dreams',
      'Fleet of the Ageless',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
        'Messenger Traversing Hackerspace',
      ],
      twoPiece: [],
      ornaments: [
        'Sprightly Vonwacq',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Sushang
  '1206': {
    slug: 'sushang',
    updated: '2026-05-31',
    fourPiece: [
      'Champion of Streetwise Boxing',
      'Thief of Shooting Meteor',
    ],
    twoPiece: [
      'Thief of Shooting Meteor',
      'Watchmaker, Master of Dream Machinations',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Talia: Kingdom of Banditry',
      'Firmament Frontline: Glamoth',
      'Space Sealing Station',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Physical_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.BE,
        Stats.ATK_P,
      ],
    },
  },
  // The Dahlia
  '1321': {
    slug: 'the-dahlia',
    updated: '2026-05-31',
    fourPiece: [
      'Iron Cavalry Against the Scourge',
      'Thief of Shooting Meteor',
    ],
    twoPiece: [
      'Sacerdos\' Relived Ordeal',
      'Messenger Traversing Hackerspace',
      'Warrior Goddess of Sun and Thunder',
      'Diviner of Distant Reach',
      'Iron Cavalry Against the Scourge',
      'Thief of Shooting Meteor',
    ],
    ornaments: [
      'Subspace ASC Center',
      'Forge of the Kalpagni Lantern',
      'Talia: Kingdom of Banditry',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.HP_P,
        Stats.EHR,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.ERR,
        Stats.BE,
      ],
    },
  },
  // The Herta
  '1401': {
    slug: 'the-herta',
    updated: '2026-05-31',
    fourPiece: [
      'Scholar Lost in Erudition',
      'Hunter of Glacial Forest',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'Hunter of Glacial Forest',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
      'Hero of Triumphant Song',
    ],
    ornaments: [
      'Izumo Gensei and Takama Divine Realm',
      'Rutilant Arena',
      'Firmament Frontline: Glamoth',
    ],
    specialist: {
      fourPiece: [
        'Poet of Mourning Collapse',
      ],
      twoPiece: [],
      ornaments: [
        'Sigonia, the Unclaimed Desolation',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Ice_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
        Stats.ERR,
      ],
    },
  },
  // Tingyun
  '1202': {
    slug: 'tingyun',
    updated: '2026-05-31',
    fourPiece: [
      'Sacerdos\' Relived Ordeal',
      'Messenger Traversing Hackerspace',
      'Musketeer of Wild Wheat',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Sprightly Vonwacq',
      'Fleet of the Ageless',
      'Broken Keel',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.ATK_P,
        Stats.HP_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.ATK_P,
        Stats.HP_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Fugue
  '1225': {
    slug: 'tingyun-fugue',
    updated: '2026-05-31',
    fourPiece: [
      'Iron Cavalry Against the Scourge',
      'Thief of Shooting Meteor',
    ],
    twoPiece: [
      'Thief of Shooting Meteor',
      'Iron Cavalry Against the Scourge',
      'Watchmaker, Master of Dream Machinations',
      'Sacerdos\' Relived Ordeal',
      'Messenger Traversing Hackerspace',
    ],
    ornaments: [
      'Subspace ASC Center',
      'Forge of the Kalpagni Lantern',
      'Talia: Kingdom of Banditry',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [
        'Sprightly Vonwacq',
        'Lushaka, the Sunken Seas',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.EHR,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.BE,
        Stats.ERR,
      ],
    },
  },
  // Topaz & Numby
  '1112': {
    slug: 'topaz',
    updated: '2026-05-31',
    fourPiece: [
      'The Ashblazing Grand Duke',
      'Pioneer Diver of Dead Waters',
    ],
    twoPiece: [
      'The Ashblazing Grand Duke',
      'Pioneer Diver of Dead Waters',
      'Scholar Lost in Erudition',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
      'Firesmith of Lava-Forging',
    ],
    ornaments: [
      'Duran, Dynasty of Running Wolves',
      'The Wondrous BananAmusement Park',
      'Izumo Gensei and Takama Divine Realm',
      'Inert Salsotto',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Fire_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Trailblazer
  '8001': {
    slug: 'trailblazer-destruction',
    updated: '2026-05-31',
    fourPiece: [
      'Scholar Lost in Erudition',
      'Champion of Streetwise Boxing',
    ],
    twoPiece: [
      'Pioneer Diver of Dead Waters',
      'Champion of Streetwise Boxing',
      'Scholar Lost in Erudition',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Rutilant Arena',
      'Firmament Frontline: Glamoth',
      'Inert Salsotto',
      'Space Sealing Station',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Physical_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Trailblazer
  '8002': {
    slug: 'trailblazer-destruction',
    updated: '2026-05-31',
    fourPiece: [
      'Scholar Lost in Erudition',
      'Champion of Streetwise Boxing',
    ],
    twoPiece: [
      'Pioneer Diver of Dead Waters',
      'Champion of Streetwise Boxing',
      'Scholar Lost in Erudition',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Rutilant Arena',
      'Firmament Frontline: Glamoth',
      'Inert Salsotto',
      'Space Sealing Station',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Physical_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Trailblazer
  '8009': {
    slug: 'trailblazer-elation',
    updated: '2026-05-31',
    fourPiece: [
      'Dreamlit Actor',
      'Diviner of Distant Reach',
      'Eagle of Twilight Line',
      'Messenger Traversing Hackerspace',
    ],
    twoPiece: [],
    ornaments: [
      'Sprightly Vonwacq',
      'City of Converging Stars',
      'Broken Keel',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [],
      twoPiece: [
        'Messenger Traversing Hackerspace',
        'Sacerdos\' Relived Ordeal',
        'Diviner of Distant Reach',
        'Warrior Goddess of Sun and Thunder',
      ],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Trailblazer
  '8010': {
    slug: 'trailblazer-elation',
    updated: '2026-05-31',
    fourPiece: [
      'Dreamlit Actor',
      'Diviner of Distant Reach',
      'Eagle of Twilight Line',
      'Messenger Traversing Hackerspace',
    ],
    twoPiece: [],
    ornaments: [
      'Sprightly Vonwacq',
      'City of Converging Stars',
      'Broken Keel',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [],
      twoPiece: [
        'Messenger Traversing Hackerspace',
        'Sacerdos\' Relived Ordeal',
        'Diviner of Distant Reach',
        'Warrior Goddess of Sun and Thunder',
      ],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Trailblazer
  '8005': {
    slug: 'trailblazer-harmony',
    updated: '2026-05-31',
    fourPiece: [
      'Watchmaker, Master of Dream Machinations',
      'Thief of Shooting Meteor',
    ],
    twoPiece: [
      'Thief of Shooting Meteor',
      'Iron Cavalry Against the Scourge',
      'Watchmaker, Master of Dream Machinations',
      'Sacerdos\' Relived Ordeal',
      'Messenger Traversing Hackerspace',
    ],
    ornaments: [
      'Subspace ASC Center',
      'Sprightly Vonwacq',
      'Forge of the Kalpagni Lantern',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.BE,
        Stats.ERR,
      ],
    },
  },
  // Trailblazer
  '8006': {
    slug: 'trailblazer-harmony',
    updated: '2026-05-31',
    fourPiece: [
      'Watchmaker, Master of Dream Machinations',
      'Thief of Shooting Meteor',
    ],
    twoPiece: [
      'Thief of Shooting Meteor',
      'Iron Cavalry Against the Scourge',
      'Watchmaker, Master of Dream Machinations',
      'Sacerdos\' Relived Ordeal',
      'Messenger Traversing Hackerspace',
    ],
    ornaments: [
      'Subspace ASC Center',
      'Sprightly Vonwacq',
      'Forge of the Kalpagni Lantern',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.BE,
        Stats.ERR,
      ],
    },
  },
  // Trailblazer
  '8003': {
    slug: 'trailblazer-preservation',
    updated: '2026-05-31',
    fourPiece: [
      'Knight of Purity Palace',
    ],
    twoPiece: [
      'Knight of Purity Palace',
      'Guard of Wuthering Snow',
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
    ],
    ornaments: [
      'Broken Keel',
      'Fleet of the Ageless',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
    ],
    mainStats: {
      mainBody: [
        Stats.DEF_P,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.DEF_P,
      ],
      mainPlanarSphere: [
        Stats.DEF_P,
        Stats.Fire_DMG,
      ],
      mainLinkRope: [
        Stats.ERR,
        Stats.DEF_P,
      ],
    },
  },
  // Trailblazer
  '8004': {
    slug: 'trailblazer-preservation',
    updated: '2026-05-31',
    fourPiece: [
      'Knight of Purity Palace',
    ],
    twoPiece: [
      'Knight of Purity Palace',
      'Guard of Wuthering Snow',
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
    ],
    ornaments: [
      'Broken Keel',
      'Fleet of the Ageless',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
    ],
    mainStats: {
      mainBody: [
        Stats.DEF_P,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.DEF_P,
      ],
      mainPlanarSphere: [
        Stats.DEF_P,
        Stats.Fire_DMG,
      ],
      mainLinkRope: [
        Stats.ERR,
        Stats.DEF_P,
      ],
    },
  },
  // Trailblazer
  '8007': {
    slug: 'trailblazer-remembrance',
    updated: '2026-11-26',
    fourPiece: [
      'World-Remaking Deliverer',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Amphoreus, The Eternal Land',
      'Sprightly Vonwacq',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Ice_DMG,
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Trailblazer
  '8008': {
    slug: 'trailblazer-remembrance',
    updated: '2026-11-26',
    fourPiece: [
      'World-Remaking Deliverer',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Amphoreus, The Eternal Land',
      'Sprightly Vonwacq',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [],
    },
    mainStats: {
      mainBody: [
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Ice_DMG,
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Tribbie
  '1403': {
    slug: 'tribbie',
    updated: '2026-05-31',
    fourPiece: [
      'Poet of Mourning Collapse',
      'Longevous Disciple',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'Longevous Disciple',
      'Genius of Brilliant Stars',
      'Poet of Mourning Collapse',
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
    ],
    ornaments: [
      'Bone Collection\'s Serene Demesne',
      'Inert Salsotto',
      'Lushaka, the Sunken Seas',
      'Penacony, Land of the Dreams',
      'Fleet of the Ageless',
    ],
    specialist: {
      fourPiece: [
        'Eagle of Twilight Line',
      ],
      twoPiece: [],
      ornaments: [
        'Sprightly Vonwacq',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.HP_P,
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.Quantum_DMG,
      ],
      mainLinkRope: [
        Stats.ERR,
        Stats.HP_P,
      ],
    },
  },
  // Welt
  '1004': {
    slug: 'welt',
    updated: '2026-05-31',
    fourPiece: [
      'Eagle of Twilight Line',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Lushaka, the Sunken Seas',
      'Sprightly Vonwacq',
    ],
    specialist: {
      fourPiece: [
        'Pioneer Diver of Dead Waters',
      ],
      twoPiece: [],
      ornaments: [
        'Pan-Cosmic Commercial Enterprise',
        'The Wondrous BananAmusement Park',
        'Izumo Gensei and Takama Divine Realm',
        'Rutilant Arena',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.EHR,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.Imaginary_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Xueyi
  '1214': {
    slug: 'xueyi',
    updated: '2026-05-31',
    fourPiece: [
      'Genius of Brilliant Stars',
      'Thief of Shooting Meteor',
    ],
    twoPiece: [
      'Thief of Shooting Meteor',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
      'Watchmaker, Master of Dream Machinations',
    ],
    ornaments: [
      'Talia: Kingdom of Banditry',
      'Space Sealing Station',
      'Inert Salsotto',
      'Firmament Frontline: Glamoth',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.ATK_P,
        Stats.Quantum_DMG,
      ],
      mainLinkRope: [
        Stats.BE,
      ],
    },
  },
  // Yanqing
  '1209': {
    slug: 'yanqing',
    updated: '2026-05-31',
    fourPiece: [
      'Scholar Lost in Erudition',
      'Hunter of Glacial Forest',
    ],
    twoPiece: [
      'Scholar Lost in Erudition',
      'Hunter of Glacial Forest',
      'Pioneer Diver of Dead Waters',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Firmament Frontline: Glamoth',
      'Rutilant Arena',
      'Space Sealing Station',
    ],
    mainStats: {
      mainBody: [
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Ice_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
      ],
    },
  },
  // Yao Guang
  '1502': {
    slug: 'yao-guang',
    updated: '2026-06-15',
    fourPiece: [
      'Diviner of Distant Reach',
    ],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Lushaka, the Sunken Seas',
      'Sprightly Vonwacq',
      'God\'s Moment of Joy',
      'Broken Keel',
    ],
    mainStats: {
      mainBody: [
        Stats.CD,
        Stats.CR,
      ],
      mainFeet: [
        Stats.SPD,
      ],
      mainPlanarSphere: [
        Stats.HP_P,
        Stats.DEF_P,
      ],
      mainLinkRope: [
        Stats.ERR,
      ],
    },
  },
  // Yukong
  '1207': {
    slug: 'yukong',
    updated: '2026-05-31',
    fourPiece: [],
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Broken Keel',
      'Fleet of the Ageless',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
    ],
    specialist: {
      fourPiece: [],
      twoPiece: [],
      ornaments: [
        'Inert Salsotto',
      ],
    },
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.SPD,
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Imaginary_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ERR,
        Stats.ATK_P,
      ],
    },
  },
  // Yunli
  '1221': {
    slug: 'yunli',
    updated: '2026-05-31',
    fourPiece: [
      'The Wind-Soaring Valorous',
      'Poet of Mourning Collapse',
      'The Ashblazing Grand Duke',
    ],
    twoPiece: [
      'The Ashblazing Grand Duke',
      'Champion of Streetwise Boxing',
      'Scholar Lost in Erudition',
      'Musketeer of Wild Wheat',
      'Prisoner in Deep Confinement',
      'The Wind-Soaring Valorous',
    ],
    ornaments: [
      'Inert Salsotto',
      'Duran, Dynasty of Running Wolves',
    ],
    mainStats: {
      mainBody: [
        Stats.CR,
        Stats.CD,
      ],
      mainFeet: [
        Stats.ATK_P,
      ],
      mainPlanarSphere: [
        Stats.Physical_DMG,
        Stats.ATK_P,
      ],
      mainLinkRope: [
        Stats.ATK_P,
        Stats.ERR,
      ],
    },
  },
}
