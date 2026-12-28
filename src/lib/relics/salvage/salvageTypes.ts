import type {
  MainStats,
  Parts,
  Sets,
  SubStats,
} from 'lib/constants/constants'
import type { JudgedTier } from 'lib/relics/salvage/characterTiers'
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

/** Characters the player plays or is preparing for. Only these are worth more than a cheap test. */
export function isActiveGroup(group: DemandGroup): boolean {
  return group === DemandGroup.USED || group === DemandGroup.PLANNED
}

/** Tiers that are judged alike. */
export enum TierGroup {
  TOP = 'TOP',
  HIGH = 'HIGH',
  LOW = 'LOW',
}

/** Shares are 0-1: 0.1 keeps a relic if it is among the best 10% of drops with the right set, slot and main stat. */
export type KeepRules = {
  tiers: Record<TierGroup, number>,
  planned: number,
  // Good relics to keep per character for the same set, slot and main stat
  copies: number,
  // Relics that passed their test to keep for characters nobody plays yet, all of them together
  future: number,
}

export const DEFAULT_KEEP_RULES: KeepRules = {
  tiers: { [TierGroup.TOP]: 0.1, [TierGroup.HIGH]: 0.05, [TierGroup.LOW]: 0.02 },
  planned: 0.2,
  copies: 5,
  future: 100,
}

// Goes up when defaults change, so that saves that never touched the old ones get the new ones
export const RULES_VERSION = 2

// Keep more, balanced, salvage more
export type Strictness = -1 | 0 | 1

/** One character that relics are judged for. */
export type SalvageDemand = {
  characterId: CharacterId,
  group: DemandGroup,
  // Only matters for characters that aren't used or planned
  tier?: JudgedTier,
  // How much an upgrade for this character counts compared to others
  weight: number,
  meta: ScorerMetadata,
  sets: SetPreference,
  // What a relic has to beat: the relics worn now, or the better loadout the app suggests
  equipped: Partial<Record<Parts, Relic>>,
}

export type SalvageOptions = {
  strictness: Strictness,
  // Also keep relics for characters the player doesn't own
  considerTopTier: boolean,
  // Prepare relics for planned pulls now instead of only keeping good ones
  farmForPlanned: boolean,
  // Never salvage relics locked in game
  protectLocked: boolean,
  rules: KeepRules,
  rulesVersion: number,
}

export const DEFAULT_SALVAGE_OPTIONS: SalvageOptions = {
  strictness: 0,
  considerTopTier: true,
  farmForPlanned: true,
  protectLocked: false,
  rules: DEFAULT_KEEP_RULES,
  rulesVersion: RULES_VERSION,
}

export enum SalvageVerdict {
  LEVEL = 'LEVEL',
  KEEP = 'KEEP',
  REVIEW = 'REVIEW',
  SALVAGE = 'SALVAGE',
}

export enum SalvageReason {
  // Level up
  UPGRADE = 'UPGRADE',
  TEST = 'TEST',
  // Keep
  LOADOUT = 'LOADOUT',
  RESERVED = 'RESERVED',
  GOOD = 'GOOD',
  PROMISING = 'PROMISING',
  BACKUP = 'BACKUP',
  BUILD = 'BUILD',
  EXCEPTIONAL = 'EXCEPTIONAL',
  LAST_MAIN_STAT = 'LAST_MAIN_STAT',
  MANUAL = 'MANUAL',
  SAVED_BUILD = 'SAVED_BUILD',
  LOCKED = 'LOCKED',
  // Your call
  CLOSE = 'CLOSE',
  NEW_SET = 'NEW_SET',
  // Salvage
  WEAK = 'WEAK',
  SPARE = 'SPARE',
  LIMIT = 'LIMIT',
  LOW_RARITY = 'LOW_RARITY',
  NO_CHARACTERS = 'NO_CHARACTERS',
}

/** How well a relic serves one character. */
export type RelicFit = {
  characterId: CharacterId,
  group: DemandGroup,
  wantedSet: boolean,
  wantedMain: boolean,
  // Potential as shown elsewhere in the app, 0-100
  currentPct: number,
  averagePct: number,
  // Share of drops (0-1) that turn out worse than this relic's average outcome
  betterThan: number,
  // Chance (0-1) to end up good enough to keep for this character
  chance: number,
}

/** After leveling to `level`, continue only if the check passes. */
export type StopPoint =
  | {
    type: 'rolls',
    level: number,
    // The check in rolls the player can count in game
    minGoodRolls: number,
    rollsDone: number,
    goodStats: SubStats[],
  }
  | {
    type: 'reveal',
    level: number,
    goodStats: SubStats[],
  }

export enum LevelKind {
  // The character has nothing usable in this slot
  OPEN_SLOT = 'OPEN_SLOT',
  // It can beat what the character has
  UPGRADE = 'UPGRADE',
  // Off-set, but it has a main stat that rarely drops and the character has none like it
  MAIN_STAT = 'MAIN_STAT',
  // The character already wears it
  WORN = 'WORN',
  // Only cheap levels, to see whether it is worth keeping for later
  TEST = 'TEST',
}

export type LevelAdvice = {
  relicId: RelicId,
  characterId: CharacterId,
  kind: LevelKind,
  // Where to stop next: the first check, or the next of the expensive steps
  levelTo: number,
  // How far it goes if every check passes
  goal: number,
  stopPoints: StopPoint[],
  // How much better the character gets on average (0-1), if known
  gain?: number,
  // Chance (0-1) to end up better than what the character has, or good enough to keep
  chance: number,
  // Relic EXP to the next stop
  exp: number,
}

export type SalvageResult = {
  relicId: RelicId,
  verdict: SalvageVerdict,
  reason: SalvageReason,
  // Character behind the verdict, if there is one
  characterId?: CharacterId,
  // Best first
  fits: RelicFit[],
  advice?: LevelAdvice,
  // Only for the reason BUILD: how much better the character's best build is with this relic, 0.05 is 5%
  buildGain?: number,
}

/** A better set of relics for a character, from relics nobody else in use needs. */
export type LoadoutSuggestion = {
  characterId: CharacterId,
  changes: { part: Parts, from?: RelicId, to: RelicId }[],
  // 0.1 is 10% better. Null if the character has an empty slot, so there is nothing fair to compare with
  gain: number | null,
  before: LoadoutStats | null,
  after: LoadoutStats | null,
}

export const LOADOUT_STATS = ['HP', 'ATK', 'DEF', 'SPD', 'CR', 'CD', 'BE', 'EHR', 'RES', 'ERR', 'OHB'] as const
/** Stats as the game shows them outside of combat. */
export type LoadoutStats = Record<typeof LOADOUT_STATS[number], number>

export type FarmingHelp = {
  characterId: CharacterId,
  // Slots with the most to gain first
  parts: Parts[],
}

export type FarmingDomainResult = {
  domainId: string,
  // Gain after a day of farming, compared to the best domain (0-1)
  relativeGain: number,
  // Infinity if no simulated drop was an upgrade
  runsPerUpgrade: number,
  helps: FarmingHelp[],
}

export type FarmingStep = {
  domainId: string,
  days: number,
  helps: FarmingHelp[],
  // Other domains that are about as good
  alternatives: string[],
}

/** A piece with a rare main stat that is worth crafting instead of farming. */
export type CraftSuggestion = {
  characterId: CharacterId,
  set: Sets,
  part: Parts,
  main: MainStats,
  // What is wrong with the one they have, if they have one
  replaces?: 'OFF_SET' | 'LOW_RARITY',
  // Whether a set bonus is active with it
  hasSetBonus: boolean,
}

export type FarmingPlan = {
  steps: FarmingStep[],
  domains: FarmingDomainResult[],
  crafts: CraftSuggestion[],
}

export type SalvagerTeam = (CharacterId | null)[]

/** Saved with the rest of the session. */
export type RelicSalvagerSession = {
  usedCharacters: CharacterId[],
  // A character is on one team at most
  teams: SalvagerTeam[],
  plannedCharacters: CharacterId[],
  ignoredCharacters: CharacterId[],
  // Upgrades for them count double
  priorityCharacters: CharacterId[],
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
  priorityCharacters: [],
  setPreferences: {},
  keptRelicIds: [],
  salvagedRelicIds: [],
  salvageGoal: null,
  importedAt: null,
  options: DEFAULT_SALVAGE_OPTIONS,
}
