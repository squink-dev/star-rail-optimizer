import type { Sets } from 'lib/constants/constants'

export type FarmingDomain = {
  id: string,
  type: 'cavern' | 'planar',
  sets: [Sets, Sets],
}

/**
 * Each domain drops two sets. The game data has no pairing, so this is kept by hand.
 * Source: https://bloxodes.com/wiki/honkai-star-rail/relics and /planar-ornaments, read 2026-12-23.
 * farmingPriority.test.ts checks that every set appears exactly once.
 */
export const FARMING_DOMAINS: FarmingDomain[] = [
  { id: 'Path of Drifting', type: 'cavern', sets: ['Musketeer of Wild Wheat', 'Passerby of Wandering Cloud'] },
  { id: 'Path of Providence', type: 'cavern', sets: ['Guard of Wuthering Snow', 'Genius of Brilliant Stars'] },
  { id: 'Path of Jabbing Punch', type: 'cavern', sets: ['Champion of Streetwise Boxing', 'Thief of Shooting Meteor'] },
  { id: 'Path of Gelid Wind', type: 'cavern', sets: ['Hunter of Glacial Forest', 'Eagle of Twilight Line'] },
  { id: 'Path of Holy Hymn', type: 'cavern', sets: ['Knight of Purity Palace', 'Band of Sizzling Thunder'] },
  { id: 'Path of Conflagration', type: 'cavern', sets: ['Firesmith of Lava-Forging', 'Wastelander of Banditry Desert'] },
  { id: 'Path of Darkness', type: 'cavern', sets: ['Prisoner in Deep Confinement', 'The Ashblazing Grand Duke'] },
  { id: 'Path of Uncertainty', type: 'cavern', sets: ['Sacerdos\' Relived Ordeal', 'Scholar Lost in Erudition'] },
  { id: 'Path of Elixir Seekers', type: 'cavern', sets: ['Longevous Disciple', 'Messenger Traversing Hackerspace'] },
  { id: 'Path of Cavalier', type: 'cavern', sets: ['Iron Cavalry Against the Scourge', 'The Wind-Soaring Valorous'] },
  { id: 'Path of Dreamdive', type: 'cavern', sets: ['Pioneer Diver of Dead Waters', 'Watchmaker, Master of Dream Machinations'] },
  { id: 'Path of Aria', type: 'cavern', sets: ['Hero of Triumphant Song', 'Poet of Mourning Collapse'] },
  { id: 'Path of Thundersurge', type: 'cavern', sets: ['Warrior Goddess of Sun and Thunder', 'Wavestrider Captain'] },
  { id: 'Path of Hidden Salvation', type: 'cavern', sets: ['Self-Enshrouded Recluse', 'World-Remaking Deliverer'] },
  { id: 'Path of Possession', type: 'cavern', sets: ['Diviner of Distant Reach', 'Ever-Glorious Magical Girl'] },
  { id: 'Path of Insight', type: 'cavern', sets: ['As Navigator Isee Sees It', 'Divine-Querying Master Smith'] },
  { id: 'Path of the Secret Actor', type: 'cavern', sets: ['Dreamlit Actor', 'The Edacious Heretic'] },
  { id: 'Untoppled Walls', type: 'planar', sets: ['Fleet of the Ageless', 'Space Sealing Station'] },
  { id: 'Permafrost', type: 'planar', sets: ['Belobog of the Architects', 'Inert Salsotto'] },
  { id: 'Smelted Heart', type: 'planar', sets: ['Sprightly Vonwacq', 'Talia: Kingdom of Banditry'] },
  { id: 'Gentle Words', type: 'planar', sets: ['Celestial Differentiator', 'Pan-Cosmic Commercial Enterprise'] },
  { id: 'Fruit of Evil', type: 'planar', sets: ['Rutilant Arena', 'Broken Keel'] },
  { id: 'Pouring Blades', type: 'planar', sets: ['Firmament Frontline: Glamoth', 'Penacony, Land of the Dreams'] },
  { id: 'To Sweet Dreams', type: 'planar', sets: ['Izumo Gensei and Takama Divine Realm', 'Sigonia, the Unclaimed Desolation'] },
  { id: 'Eternal Comedy', type: 'planar', sets: ['Duran, Dynasty of Running Wolves', 'Forge of the Kalpagni Lantern'] },
  { id: 'Famished Worker', type: 'planar', sets: ['Lushaka, the Sunken Seas', 'The Wondrous BananAmusement Park'] },
  { id: 'Unceasing Strife', type: 'planar', sets: ['Bone Collection\'s Serene Demesne', 'Giant Tree of Rapt Brooding'] },
  { id: 'Moonlit Blood', type: 'planar', sets: ['Arcadia of Woven Dreams', 'Revelry by the Sea'] },
  { id: 'Within the West Wind', type: 'planar', sets: ['Amphoreus, The Eternal Land', 'Tengoku@Livestream'] },
  { id: 'Gilded Recollection', type: 'planar', sets: ['City of Converging Stars', 'Punklorde Stage Zero'] },
  { id: 'Bugs Incoming', type: 'planar', sets: ['Cosmic Life Sciences Institute', 'Fallen Star Anchorage'] },
  { id: 'Dramatis Personae', type: 'planar', sets: ['God\'s Moment of Joy', 'Subspace ASC Center'] },
]
