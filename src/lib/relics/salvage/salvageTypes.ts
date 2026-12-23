import type {
  Parts,
  SubStats,
} from 'lib/constants/constants'
import type { ScorerMetadata } from 'lib/relics/scoring/types'
import type {
  SetsOrnaments,
  SetsRelics,
} from 'lib/sets/setConfigRegistry'
import type { CharacterId } from 'types/character'
import type {
  Relic,
  RelicId,
} from 'types/relic'

export type SetPreference = {
  fourPiece: SetsRelics[],
  twoPiece: SetsRelics[],
  ornaments: SetsOrnaments[],
}

export enum SetPreferenceSource {
  USER = 'USER',
  PRYDWEN = 'PRYDWEN',
  OPTIMIZER = 'OPTIMIZER',
  NONE = 'NONE',
}

export enum DemandGroup {
  USED = 'USED',
  PLANNED = 'PLANNED',
  OWNED = 'OWNED',
}

/** One character that relics are judged for. */
export type SalvageDemand = {
  characterId: CharacterId,
  group: DemandGroup,
  meta: ScorerMetadata,
  sets: SetPreference,
  equipped: Partial<Record<Parts, Relic>>,
}

export type SalvageOptions = {
  // Added to every bar. Positive salvages more, negative keeps more
  strictness: number,
  // Lowest chance (0-1) of reaching the target that still justifies leveling
  minChance: number,
  protectLocked: boolean,
  protectLastUsable: boolean,
  suggestDuplicates: boolean,
}

export const DEFAULT_SALVAGE_OPTIONS: SalvageOptions = {
  strictness: 0,
  minChance: 0.2,
  protectLocked: false,
  protectLastUsable: true,
  suggestDuplicates: false,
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
  DUPLICATE = 'DUPLICATE',
  LOW_RARITY = 'LOW_RARITY',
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
  stopPoints: StopPoint[],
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
  teams: SalvagerTeam[],
  plannedCharacters: CharacterId[],
  ignoredCharacters: CharacterId[],
  setPreferences: Partial<Record<CharacterId, SetPreference>>,
  keptRelicIds: RelicId[],
  options: SalvageOptions,
}

export const DEFAULT_SALVAGER_SESSION: RelicSalvagerSession = {
  teams: [],
  plannedCharacters: [],
  ignoredCharacters: [],
  setPreferences: {},
  keptRelicIds: [],
  options: DEFAULT_SALVAGE_OPTIONS,
}
