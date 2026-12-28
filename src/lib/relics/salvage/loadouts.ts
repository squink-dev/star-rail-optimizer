import {
  type Parts,
  PartsArray,
  RelicSetFilterOptions,
  Stats,
} from 'lib/constants/constants'
import { BasicStatToKey } from 'lib/optimization/basicStatsArray'
import {
  type BuildRelic,
  type BuildScenario,
  createStatBuildScore,
  findBestBuild,
  type StatBuildScore,
} from 'lib/relics/salvage/buildCheck'
import { CAVERN_PARTS } from 'lib/relics/salvage/dropSimulation'
import {
  relicUnits,
  setUnits,
  wantsMainStat,
} from 'lib/relics/salvage/gearValue'
import {
  DemandGroup,
  type LoadoutStats,
  type LoadoutSuggestion,
  type SalvageDemand,
} from 'lib/relics/salvage/salvageTypes'
import {
  getSetFactor,
  OFF_SET_FACTOR,
} from 'lib/sets/recommendations/setPreferences'
import type { CharacterId } from 'types/character'
import type { RelicSetFilters } from 'types/form'
import { ScoringConfigType } from 'types/metadata'
import type {
  Relic,
  RelicId,
} from 'types/relic'

// A relic below this level has too little of its main stat to be worth wearing yet
const MIN_LEVEL = 9
export const MIN_LOADOUT_GAIN = 0.03
// Rounding aside, a suggestion never costs damage
const MAX_LOSS = 0.002
// Swaps that add less than this are left out
const MIN_SWAP_GAIN = 0.005
// One unit of relic score is worth about 0.2% damage (see gearValue.ts)
const UNIT_VALUE = 0.002
// The damage model can't see everything, like energy or staying alive. Supports lean on the relic score more
const SCORE_WEIGHT_DPS = 0.25
const SCORE_WEIGHT_SUPPORT = 1
// Losing one of these costs turns, which the damage model doesn't count
const SPEED_BREAKPOINTS = [120, 134, 143, 160]
const UNMET_LIMIT = 0.5

export type StatLimit = { stat: keyof LoadoutStats, min: number, max: number }

/** What the player set up for the character in the optimizer. */
export type LoadoutProfile = {
  mains: Partial<Record<Parts, string[]>>,
  relicSets: RelicSetFilters,
  ornamentSets: string[],
  limits: StatLimit[],
  // The limits are for stats in combat
  inCombat: boolean,
}

export type LoadoutInput = {
  relics: Relic[],
  // At their current level
  buildRelics: Map<RelicId, BuildRelic>,
  demands: SalvageDemand[],
  profiles: Map<CharacterId, LoadoutProfile>,
  scenarios: BuildScenario[],
}

export type LoadoutOutput = {
  suggestions: LoadoutSuggestion[],
  // The same demands, but wearing what is suggested for them
  demands: SalvageDemand[],
  reserved: Map<RelicId, SalvageDemand>,
}

export type Loadout = Partial<Record<Parts, BuildRelic>>

/**
 * Finds the best relics each character in use could wear right now, and puts relics aside for planned ones.
 * Nothing is taken from another character in use, and every relic goes to one character: priority first, then damage dealers.
 */
export function suggestLoadouts({ relics, buildRelics, demands, profiles, scenarios }: LoadoutInput): LoadoutOutput {
  const relicsById = new Map(relics.map((relic) => [relic.id, relic]))
  const used = demands.filter((demand) => demand.group === DemandGroup.USED)
  const usedIds = new Set(used.map((demand) => demand.characterId))
  const available = new Map(
    relics
      .filter((relic) => relic.grade === 5 && relic.enhance >= MIN_LEVEL && !(relic.equippedBy && usedIds.has(relic.equippedBy)))
      .map((relic) => [relic.id, relic]),
  )

  const suggestions: LoadoutSuggestion[] = []
  const reserved = new Map<RelicId, SalvageDemand>()
  const equipped = new Map<CharacterId, SalvageDemand['equipped']>()

  const isDealer = ({ characterId }: SalvageDemand) =>
    scenarios.some((entry) => entry.characterId === characterId && entry.configType === ScoringConfigType.DPS)
  const inOrder = used.slice().sort((a, b) => b.weight - a.weight || Number(isDealer(b)) - Number(isDealer(a)))
  for (const demand of inOrder) {
    const suggestion = suggest(demand, [...available.values()], buildRelics, profiles.get(demand.characterId), scenarios)
    if (!suggestion) continue
    suggestions.push(suggestion)
    const next = { ...demand.equipped }
    for (const { part, to } of suggestion.changes) {
      next[part] = relicsById.get(to)
      reserved.set(to, demand)
      available.delete(to)
    }
    equipped.set(demand.characterId, next)
  }

  const planned = demands.filter((demand) => demand.group === DemandGroup.PLANNED).sort((a, b) => b.weight - a.weight)
  for (const demand of planned) {
    const picks = pickByScore(demand, [...available.values()].filter((relic) => !relic.equippedBy))
    Object.values(picks).forEach((relic) => {
      reserved.set(relic.id, demand)
      available.delete(relic.id)
    })
    equipped.set(demand.characterId, picks)
  }

  return { suggestions, reserved, demands: demands.map((demand) => ({ ...demand, equipped: equipped.get(demand.characterId) ?? demand.equipped })) }
}

export function allowsMainStat(relic: Relic, demand: SalvageDemand, profile: LoadoutProfile | undefined): boolean {
  const mains = profile?.mains[relic.part]
  return mains?.length ? mains.includes(relic.main.stat) : wantsMainStat(relic, demand.meta)
}

function suggest(
  demand: SalvageDemand,
  candidates: Relic[],
  buildRelics: Map<RelicId, BuildRelic>,
  profile: LoadoutProfile | undefined,
  scenarios: BuildScenario[],
): LoadoutSuggestion | null {
  const current: Loadout = {}
  for (const part of PartsArray) {
    const relic = demand.equipped[part]
    if (relic) current[part] = buildRelics.get(relic.id)
  }
  const allowed = PartsArray.flatMap((part) => {
    const inSlot = candidates.filter((relic) => relic.part === part)
    const matching = inSlot.filter((relic) => allowsMainStat(relic, demand, profile))
    // Anything is better than an empty slot
    return matching.length || current[part] ? matching : inSlot
  })
  if (!allowed.length) return null

  const units = new Map([...allowed, ...Object.values(demand.equipped)].map((relic) => [relic.id, relicUnits(relic, demand.meta)]))
  const models = scenarios.filter((entry) => entry.characterId === demand.characterId).map((scenario) => createStatBuildScore(scenario))
  const score = createLoadoutScore(demand, units, models, profile, current)

  const isWeaker = createWeakerCheck(demand, models, profile, current)
  const pool = [...Object.values(current), ...allowed.map((relic) => buildRelics.get(relic.id)!)]
  const best = findBestBuild(pool, (option) => isWeaker(option) ? 0 : score(option), current)
  const build = dropSmallSwaps(best.build, current, (option) => isWeaker(option) ? 0 : score(option))
  const changes = PartsArray.flatMap((part) => {
    const to = build[part]?.id
    return to && to !== current[part]?.id ? [{ part, from: current[part]?.id, to }] : []
  })
  if (!changes.length) return null

  const hasGap = PartsArray.some((part) => !current[part])
  const gain = score(build) / score(current) - 1
  if (!hasGap && gain < MIN_LOADOUT_GAIN) return null
  return {
    characterId: demand.characterId,
    changes,
    gain: hasGap ? null : gain,
    before: models[0]?.(current).basic ?? null,
    after: models[0]?.(build).basic ?? null,
  }
}

/** Judges builds the same way everywhere, so nothing is leveled that wouldn't be suggested afterwards. */
export function createLoadoutScore(
  demand: SalvageDemand,
  units: Map<RelicId, number>,
  models: StatBuildScore[],
  profile: LoadoutProfile | undefined,
  current: Loadout,
): (build: Loadout) => number {
  const supports = models.length > 0 && !models.some((model) => model.configType === ScoringConfigType.DPS)
  const scoreWeight = models.length ? (supports ? SCORE_WEIGHT_SUPPORT : SCORE_WEIGHT_DPS) : 1
  const limits = [...(profile?.limits ?? [])]
  const speed = models[0]?.(current).basic.SPD ?? 0
  const breakpoint = SPEED_BREAKPOINTS.filter((value) => speed >= value).pop()

  return (build) => {
    const relicScore = Object.values(build).reduce((sum, relic) => sum + (units.get(relic.id) ?? 0), 0)
      + setUnits(build as SalvageDemand['equipped'], demand.sets)
    let score = Math.exp(UNIT_VALUE * scoreWeight * relicScore)
    if (models.length) {
      const results = models.map((model) => model(build))
      for (const { score: value } of results) score *= Math.max(value, 1e-9) ** (1 / results.length)
      const stats = profile?.inCombat ? results[0].combat : results[0].basic
      for (const { stat, min, max } of limits) score *= limitFactor(stats[stat], min, max)
      if (breakpoint) score *= limitFactor(results[0].basic.SPD, breakpoint, Infinity)
      // Two opinions multiplied would double the gain, so take the average
      score **= 1 / (1 + scoreWeight)
    }
    return score * setFilterFactor(build, profile)
  }
}

/**
 * Whether a build gives up something the scores can't make up for:
 * damage of a damage dealer, or a support's full set or energy, which help the team in ways that no score here sees.
 */
export function createWeakerCheck(
  demand: SalvageDemand,
  models: StatBuildScore[],
  profile: LoadoutProfile | undefined,
  current: Loadout,
): (build: Loadout) => boolean {
  const checks: ((build: Loadout) => boolean)[] = []

  if (!models.length || models.some((model) => model.configType !== ScoringConfigType.DPS)) {
    const hasFullSet = (build: Loadout) => demand.sets.fourPiece.some((set) => CAVERN_PARTS.every((part) => build[part]?.set === set))
    if (hasFullSet(current)) checks.push((build) => !hasFullSet(build))
    if (givesEnergy(current)) checks.push((build) => !givesEnergy(build))
  }

  if (models.some((model) => model.configType === ScoringConfigType.DPS) && PartsArray.every((part) => current[part])) {
    // Meeting the player's own limits can cost damage
    const worn = models[0](current)
    const stats = profile?.inCombat ? worn.combat : worn.basic
    const meetsLimits = (profile?.limits ?? []).every(({ stat, min, max }) => limitFactor(stats[stat], min, max) === 1)
      && setFilterFactor(current, profile) === 1
    const strength = (build: Loadout) => models.reduce((product, model) => product * Math.max(model(build).score, 1e-9) ** (1 / models.length), 1)
    const enough = strength(current) * (1 - MAX_LOSS)
    if (meetsLimits) checks.push((build) => strength(build) < enough)
  }

  return (build) => checks.some((isWeaker) => isWeaker(build))
}

function givesEnergy({ LinkRope: rope }: Loadout): boolean {
  // The main stat comes last
  return rope?.condensedStats.at(-1)?.[0] === BasicStatToKey[Stats.ERR]
}

/** Builds that miss a limit lose to all builds that meet it, and closer is better. */
function limitFactor(value: number, min: number, max: number): number {
  if (value < min) return UNMET_LIMIT * value / min
  return value > max ? UNMET_LIMIT * max / value : 1
}

function setFilterFactor(build: Loadout, profile: LoadoutProfile | undefined): number {
  if (!profile) return 1
  const { relicSets, ornamentSets } = profile
  const counts = new Map<string, number>()
  for (const relic of Object.values(build)) counts.set(relic.set, (counts.get(relic.set) ?? 0) + 1)
  const count = (set: string | undefined) => set ? (counts.get(set) ?? 0) : 0

  let factor = 1
  if (relicSets.length) {
    const cavernSets = new Set((['Head', 'Hands', 'Body', 'Feet'] as Parts[]).flatMap((part) => build[part]?.set ?? []))
    const pairs = [...cavernSets].filter((set) => count(set) >= 2)
    const met = relicSets.some(([type, first, second]) => {
      if (type === RelicSetFilterOptions.relic4Piece) return count(first) >= 4
      if (type === RelicSetFilterOptions.relic2Plus2Piece) return first === second ? count(first) >= 4 : count(first) >= 2 && count(second) >= 2
      if (type === RelicSetFilterOptions.relic2PlusAny) return count(first) >= 2
      return pairs.length >= 2 || pairs.some((set) => count(set) >= 4)
    })
    if (!met) factor *= UNMET_LIMIT
  }
  if (ornamentSets.length && !ornamentSets.some((set) => count(set) >= 2)) factor *= UNMET_LIMIT
  return factor
}

/** Undoes swaps that add almost nothing, least useful first. */
export function dropSmallSwaps(best: Loadout, current: Loadout, score: (build: Loadout) => number): Loadout {
  let build = best
  for (;;) {
    const total = score(build)
    const undone = PartsArray
      .filter((part) => current[part] && build[part]?.id !== current[part].id)
      .map((part) => ({ ...build, [part]: current[part] }))
      .map((option) => ({ option, value: score(option) }))
      .sort((a, b) => b.value - a.value)[0]
    if (!undone || undone.value < total * (1 - MIN_SWAP_GAIN)) return build
    build = undone.option
  }
}

/** The best relic per slot for a planned character, by relic score and set bonuses alone. */
function pickByScore(demand: SalvageDemand, candidates: Relic[]): Partial<Record<Parts, Relic>> {
  const byId = new Map(candidates.map((relic) => [relic.id, relic]))
  const units = new Map(candidates.map((relic) => [relic.id, relicUnits(relic, demand.meta)]))
  const pool = candidates
    .filter((relic) => wantsMainStat(relic, demand.meta) && getSetFactor(relic, demand.sets) !== OFF_SET_FACTOR)
    .map((relic): BuildRelic => ({ id: relic.id, part: relic.part, set: relic.set, condensedStats: [], atRisk: false }))
  const { build } = findBestBuild(
    pool,
    (option) => Object.values(option).reduce((sum, relic) => sum + units.get(relic.id)!, 0) + setUnits(option as SalvageDemand['equipped'], demand.sets),
  )
  return Object.fromEntries(PartsArray.flatMap((part) => build[part] ? [[part, byId.get(build[part].id)!]] : []))
}
