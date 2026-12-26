import type {
  Parts,
  SubStats,
} from 'lib/constants/constants'
import {
  type JudgedTier,
  Tier,
} from 'lib/relics/salvage/characterTiers'
import type { ScorerMetadata } from 'lib/relics/scoring/types'
import type { SetPreference } from 'lib/sets/recommendations/setPreferences'
import type { CharacterId } from 'types/character'
import type {
  Relic,
  RelicId,
} from 'types/relic'

export enum DemandGroup {
  USED = 'USED',
  PLANNED = 'PLANNED',
  // Owned but not used, and not owned at all. Both are judged by tier
  OWNED = 'OWNED',
  UNOWNED = 'UNOWNED',
}

/** Characters the player plays or wants to play. Only these are worth spending materials on. */
export function isActiveGroup(group: DemandGroup): boolean {
  return group === DemandGroup.USED || group === DemandGroup.PLANNED
}

/** Fit a relic needs, 0-100. */
export type FitTargets = {
  // Characters in use need about what they wear now, within these limits
  usedMin: number,
  usedMax: number,
  planned: number,
  // Subtracted from the tier's number for characters the player owns but doesn't use
  ownedLeniency: number,
  tiers: Record<JudgedTier, number>,
  // How many good relics to keep per character for the same set, slot and main stat
  spares: { used: number, planned: number, others: number },
}

export const DEFAULT_FIT_TARGETS: FitTargets = {
  usedMin: 30,
  usedMax: 75,
  planned: 50,
  ownedLeniency: 5,
  tiers: { [Tier.T0]: 65, [Tier.T0_5]: 70, [Tier.T1]: 75, [Tier.T1_5]: 80, [Tier.T2]: 85, [Tier.T3]: 90, [Tier.T4]: 95 },
  spares: { used: 3, planned: 2, others: 1 },
}

// Keep more, balanced, salvage more
export type Strictness = -1 | 0 | 1

/** One character that relics are judged for. */
export type SalvageDemand = {
  characterId: CharacterId,
  group: DemandGroup,
  // Only matters for characters that aren't used or planned
  tier?: JudgedTier,
  meta: ScorerMetadata,
  sets: SetPreference,
  equipped: Partial<Record<Parts, Relic>>,
}

export type SalvageOptions = {
  // Moves every bar by a share of what is left up to 100, so high bars barely change
  strictness: Strictness,
  // Lowest chance (0-1) of reaching the target that still justifies leveling
  minChance: number,
  protectLocked: boolean,
  protectLastUsable: boolean,
  // Also judge relics for characters the player doesn't own
  considerTopTier: boolean,
  // Keep relics that the best build of a character in use can't do without
  checkBuilds: boolean,
  fit: FitTargets,
}

export const DEFAULT_SALVAGE_OPTIONS: SalvageOptions = {
  strictness: 0,
  minChance: 0.2,
  protectLocked: false,
  protectLastUsable: true,
  considerTopTier: false,
  checkBuilds: true,
  fit: DEFAULT_FIT_TARGETS,
}

export enum SalvageVerdict {
  LEVEL = 'LEVEL',
  KEEP = 'KEEP',
  REVIEW = 'REVIEW',
  SALVAGE = 'SALVAGE',
}

export enum SalvageReason {
  FIT = 'FIT',
  MANUAL = 'MANUAL',
  LOCKED = 'LOCKED',
  SAVED_BUILD = 'SAVED_BUILD',
  LAST_USABLE = 'LAST_USABLE',
  EXCEPTIONAL = 'EXCEPTIONAL',
  SPARE = 'SPARE',
  LOW_RARITY = 'LOW_RARITY',
  BUILD = 'BUILD',
}

/** How well a relic serves one character. All fits are potential percentages times the set factor. */
export type RelicFit = {
  characterId: CharacterId,
  group: DemandGroup,
  setFactor: number,
  currentFit: number,
  averageFit: number,
  bar: number,
  // Worth leveling only if it can beat this: the highest of the bar, the equipped relic and a fixed minimum
  target: number,
  keepChance: number,
  upgradeChance: number,
}

/** After leveling to `level`, continue only if the check passes. */
export type StopPoint =
  | {
    type: 'rolls',
    level: number,
    // Continue at or above this potential, as shown elsewhere in the app (no set factor)
    minScore: number,
    // The same check in rolls the player can count in game
    minGoodRolls: number,
    rollsDone: number,
    goodStats: SubStats[],
  }
  | {
    type: 'reveal',
    level: number,
    goodStats: SubStats[],
  }

export type SalvageResult = {
  relicId: RelicId,
  verdict: SalvageVerdict,
  reason: SalvageReason,
  // Character behind the verdict, if there is one
  characterId?: CharacterId,
  // Best first
  fits: RelicFit[],
  // Only for relics worth leveling: the first stop point, or the maximum if there is none
  levelTo?: number,
  stopPoints: StopPoint[],
  // Only for the reason BUILD: how much better the character's best build is with this relic, 0.05 is 5%
  buildGain?: number,
  // For the spare reason: how many better ones the character has
  spares?: number,
}

export type FarmingBeneficiary = {
  characterId: CharacterId,
  // Share of the domain's total gain, 0-1
  share: number,
  parts: Parts[],
}

export type FarmingResult = {
  domainId: string,
  // Average fit points gained per run
  gainPerRun: number,
  // Infinity if no simulated drop was an upgrade
  runsPerUpgrade: number,
  beneficiaries: FarmingBeneficiary[],
}

export type SalvagerTeam = (CharacterId | null)[]

/** Saved with the rest of the session. */
export type RelicSalvagerSession = {
  usedCharacters: CharacterId[],
  // Optional. The build check uses them as teammates
  teams: SalvagerTeam[],
  plannedCharacters: CharacterId[],
  ignoredCharacters: CharacterId[],
  setPreferences: Partial<Record<CharacterId, SetPreference>>,
  keptRelicIds: RelicId[],
  // Ticked off in the salvage list, until the next import removes them
  salvagedRelicIds: RelicId[],
  // How many relics to salvage. Null means all of the suggested ones
  salvageGoal: number | null,
  // Time of the last import, in ms
  importedAt: number | null,
  options: SalvageOptions,
}

export const DEFAULT_SALVAGER_SESSION: RelicSalvagerSession = {
  usedCharacters: [],
  teams: [],
  plannedCharacters: [],
  ignoredCharacters: [],
  setPreferences: {},
  keptRelicIds: [],
  salvagedRelicIds: [],
  salvageGoal: null,
  importedAt: null,
  options: DEFAULT_SALVAGE_OPTIONS,
}
