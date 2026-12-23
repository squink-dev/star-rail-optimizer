import type { SetPreference } from 'lib/relics/salvage/salvageTypes'
import type { CharacterId } from 'types/character'

export type PrydwenSetRecommendation = SetPreference & {
  slug: string,
  // Last updated date shown on the guide
  updated: string,
}

/**
 * Relic sets listed on each character's Prydwen guide, read by hand on 2026-12-23. Set names only.
 * "X + Flex" rows are stored as two-piece options. Situational tables are included, so nothing Prydwen lists counts as off-set.
 * Buffed variants use the entry of the base id.
 * Source: https://www.prydwen.gg/star-rail/characters/<slug>
 */
export const PRYDWEN_SETS: Partial<Record<CharacterId, PrydwenSetRecommendation>> = {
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
  },
  // Tingyun
  '1202': {
    slug: 'tingyun',
    updated: '2026-05-31',
    fourPiece: [
      'Sacerdos\' Relived Ordeal',
      'Messenger Traversing Hackerspace',
      'Musketeer of Wild Wheat',
      'Eagle of Twilight Line',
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
      'Sprightly Vonwacq',
    ],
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
  },
  // Dan Heng • Permansor Terrae
  '1414': {
    slug: 'dan-heng-permansor-terrae',
    updated: '2026-05-31',
    fourPiece: [
      'Self-Enshrouded Recluse',
      'Warrior Goddess of Sun and Thunder',
      'Sacerdos\' Relived Ordeal',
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
      'Talia: Kingdom of Banditry',
    ],
  },
  // Gallagher
  '1301': {
    slug: 'gallagher',
    updated: '2026-05-31',
    fourPiece: [
      'Warrior Goddess of Sun and Thunder',
      'Iron Cavalry Against the Scourge',
      'Thief of Shooting Meteor',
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
      'Fleet of the Ageless',
      'Broken Keel',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
      'Giant Tree of Rapt Brooding',
    ],
  },
  // Kafka
  '1005': {
    slug: 'kafka',
    updated: '2026-05-31',
    fourPiece: [
      'Eagle of Twilight Line',
      'Prisoner in Deep Confinement',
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
      'Revelry by the Sea',
      'Firmament Frontline: Glamoth',
      'Pan-Cosmic Commercial Enterprise',
    ],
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
  },
  // Fu Xuan
  '1208': {
    slug: 'fu-xuan',
    updated: '2026-05-31',
    fourPiece: [
      'Warrior Goddess of Sun and Thunder',
      'Longevous Disciple',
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
  },
  // Lingsha
  '1222': {
    slug: 'lingsha',
    updated: '2026-05-31',
    fourPiece: [
      'Iron Cavalry Against the Scourge',
      'Warrior Goddess of Sun and Thunder',
      'Passerby of Wandering Cloud',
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
  },
  // Jiaoqiu
  '1218': {
    slug: 'jiaoqiu',
    updated: '2026-05-31',
    fourPiece: [
      'Eagle of Twilight Line',
      'Prisoner in Deep Confinement',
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
      'Pan-Cosmic Commercial Enterprise',
    ],
  },
  // Trailblazer
  '8005': {
    slug: 'trailblazer-harmony',
    updated: '2026-05-31',
    fourPiece: [
      'Watchmaker, Master of Dream Machinations',
      'Thief of Shooting Meteor',
      'Eagle of Twilight Line',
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
  },
  // Trailblazer
  '8006': {
    slug: 'trailblazer-harmony',
    updated: '2026-05-31',
    fourPiece: [
      'Watchmaker, Master of Dream Machinations',
      'Thief of Shooting Meteor',
      'Eagle of Twilight Line',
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
  },
  // Trailblazer
  '8007': {
    slug: 'trailblazer-remembrance',
    updated: '2026-11-26',
    fourPiece: [
      'World-Remaking Deliverer',
      'Eagle of Twilight Line',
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
  },
  // Trailblazer
  '8008': {
    slug: 'trailblazer-remembrance',
    updated: '2026-11-26',
    fourPiece: [
      'World-Remaking Deliverer',
      'Eagle of Twilight Line',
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
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Sprightly Vonwacq',
      'City of Converging Stars',
      'Broken Keel',
      'Lushaka, the Sunken Seas',
    ],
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
    twoPiece: [
      'Messenger Traversing Hackerspace',
      'Sacerdos\' Relived Ordeal',
      'Diviner of Distant Reach',
      'Warrior Goddess of Sun and Thunder',
    ],
    ornaments: [
      'Sprightly Vonwacq',
      'City of Converging Stars',
      'Broken Keel',
      'Lushaka, the Sunken Seas',
    ],
  },
  // Astra Yao
  '1515': {
    slug: 'astra-yao',
    updated: '2026-12-23',
    fourPiece: [
      'The Edacious Heretic',
      'Eagle of Twilight Line',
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
  },
  // Welt
  '1004': {
    slug: 'welt',
    updated: '2026-05-31',
    fourPiece: [
      'Eagle of Twilight Line',
      'Pioneer Diver of Dead Waters',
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
      'Pan-Cosmic Commercial Enterprise',
      'The Wondrous BananAmusement Park',
      'Izumo Gensei and Takama Divine Realm',
      'Rutilant Arena',
    ],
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
  },
  // Lynx
  '1110': {
    slug: 'lynx',
    updated: '2026-05-31',
    fourPiece: [
      'Warrior Goddess of Sun and Thunder',
      'Messenger Traversing Hackerspace',
      'Passerby of Wandering Cloud',
      'Sacerdos\' Relived Ordeal',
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
  },
  // Asta
  '1009': {
    slug: 'asta',
    updated: '2026-05-31',
    fourPiece: [
      'Messenger Traversing Hackerspace',
      'Eagle of Twilight Line',
      'Watchmaker, Master of Dream Machinations',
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
  },
  // Guinaifen
  '1210': {
    slug: 'guinaifen',
    updated: '2026-05-31',
    fourPiece: [
      'Prisoner in Deep Confinement',
      'Iron Cavalry Against the Scourge',
    ],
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
      'Firmament Frontline: Glamoth',
      'Forge of the Kalpagni Lantern',
      'Sprightly Vonwacq',
    ],
  },
  // Hanya
  '1215': {
    slug: 'hanya',
    updated: '2026-05-31',
    fourPiece: [
      'Messenger Traversing Hackerspace',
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
      'Broken Keel',
      'Fleet of the Ageless',
      'Penacony, Land of the Dreams',
      'Lushaka, the Sunken Seas',
      'Sprightly Vonwacq',
    ],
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
      'Inert Salsotto',
    ],
  },
}
