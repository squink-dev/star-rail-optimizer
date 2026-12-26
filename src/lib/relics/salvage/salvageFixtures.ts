import { Acheron } from 'lib/conditionals/character/1300/Acheron'
import {
  Parts,
  Sets,
  Stats,
  type SubStats,
  SubStatValues,
} from 'lib/constants/constants'
import {
  DemandGroup,
  type SalvageDemand,
} from 'lib/relics/salvage/salvageTypes'
import { RelicScorer } from 'lib/relics/scoring/relicScorer'
import type { SetPreference } from 'lib/sets/recommendations/setPreferences'
import { Metadata } from 'lib/state/metadataInitializer'
import type { Relic } from 'types/relic'

Metadata.initialize()

/** Relics and characters for the salvager's tests. */
export const scorer = new RelicScorer()
export const acheronMeta = scorer.getMeta(Acheron.id)
export const WANTED = Sets.PioneerDiverOfDeadWaters
export const UNWANTED = Sets.PasserbyOfWanderingCloud
export const SETS: SetPreference = { fourPiece: [WANTED], twoPiece: [Sets.MusketeerOfWildWheat], ornaments: [Sets.IzumoGenseiAndTakamaDivineRealm] }

let nextId = 0

export function line(stat: SubStats, rolls = 1) {
  return { stat, value: SubStatValues[stat][5].mid * rolls }
}

export function makeRelic(overrides: Partial<Relic> = {}): Relic {
  return {
    id: `relic-${nextId++}` as Relic['id'],
    set: WANTED,
    part: Parts.Head,
    grade: 5,
    enhance: 0,
    equippedBy: undefined,
    verified: true,
    ageIndex: 0,
    weightScore: 0,
    initialRolls: 4,
    main: { stat: Stats.HP, value: 112 },
    augmentedStats: {} as Relic['augmentedStats'],
    substats: [line(Stats.CR), line(Stats.CD), line(Stats.ATK_P), line(Stats.SPD)],
    previewSubstats: [],
    ...overrides,
  }
}

export const strong = (overrides: Partial<Relic> = {}) => makeRelic(overrides)
export const weak = (overrides: Partial<Relic> = {}) =>
  makeRelic({ substats: [line(Stats.HP), line(Stats.DEF), line(Stats.DEF_P), line(Stats.RES)], ...overrides })
export const finished = (overrides: Partial<Relic> = {}) =>
  makeRelic({ enhance: 15, substats: [line(Stats.CR, 3), line(Stats.CD, 3), line(Stats.ATK_P, 2), line(Stats.SPD)], ...overrides })

export function makeDemand(overrides: Partial<SalvageDemand> = {}): SalvageDemand {
  return { characterId: Acheron.id, group: DemandGroup.USED, weight: 1, meta: acheronMeta, sets: SETS, equipped: {}, ...overrides }
}
