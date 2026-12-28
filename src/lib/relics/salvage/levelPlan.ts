import {
  type Parts,
  PartsArray,
} from 'lib/constants/constants'
import { probabilityOfCorrectStat } from 'lib/relics/estTbp/estTbp'
import {
  type BuildRelic,
  type BuildScenario,
  createStatBuildScore,
  findBestBuild,
} from 'lib/relics/salvage/buildCheck'
import {
  createRandom,
  simulateLeveling,
} from 'lib/relics/salvage/dropSimulation'
import {
  finishedUnits,
  isFinished,
  mainStatUnits,
  maxLevel,
  relicUnits,
  wantsMainStat,
} from 'lib/relics/salvage/gearValue'
import {
  allowsMainStat,
  createLoadoutScore,
  createWeakerCheck,
  dropSmallSwaps,
  type Loadout,
  type LoadoutProfile,
  MIN_LOADOUT_GAIN,
} from 'lib/relics/salvage/loadouts'
import {
  toBuildRelic,
  toStages,
} from 'lib/relics/salvage/relicStages'
import {
  computeRollOutlook,
  computeStopPoints,
} from 'lib/relics/salvage/rollOutlook'
import {
  DemandGroup,
  type LevelAdvice,
  LevelKind,
  type SalvageDemand,
} from 'lib/relics/salvage/salvageTypes'
import type { ScorerMetadata } from 'lib/relics/scoring/types'
import {
  getSetFactor,
  OFF_SET_FACTOR,
} from 'lib/sets/recommendations/setPreferences'
import type { CharacterId } from 'types/character'
import type {
  Relic,
  RelicId,
} from 'types/relic'

/** Relic EXP to a level, from the game's data. */
const EXP_TO_LEVEL: Record<number, Record<number, number>> = {
  5: { 0: 0, 3: 2400, 6: 7500, 9: 17500, 12: 37000, 15: 76000 },
  4: { 0: 0, 3: 1800, 6: 5600, 9: 13000, 12: 27500 },
}

const MAX_ADVICE = 8
// Chance to still become good enough that a relic needs to be worth keeping. The later levels cost far more
const CHANCE_AT: Record<number, number> = { 0: 0.2, 3: 0.2, 6: 0.3, 9: 0.45, 12: 0.65 }
// Leveling for a build costs far more than waiting, so it needs better odds than that
const LEVEL_CHANCE_AT: Record<number, number> = { 0: 0.5, 3: 0.5, 6: 0.55, 9: 0.65, 12: 0.8 }
// The last levels cost the most, so even a sure upgrade stops here first to see whether something else needs the EXP more
const STAGES = [9, 12, 15]
const OUTCOMES = 60
const SEED = 20261227
const MIN_WORN_GAIN = 0.01
// Main stats this rare are worth a few levels in any set until the right one drops
const RARE_MAIN_STAT = 0.1
const STOPGAP_LEVEL = 9
// About what a main stat is worth at that level
const STOPGAP_GAIN = 0.08
export const TEST_LEVEL = 6

export function chanceAt(level: number): number {
  return CHANCE_AT[level] ?? 0
}

function levelChanceAt(level: number): number {
  return LEVEL_CHANCE_AT[Math.floor(level / 3) * 3] ?? 0
}

export function expBetween(relic: Pick<Relic, 'grade'>, from: number, to: number): number {
  const table = EXP_TO_LEVEL[relic.grade] ?? EXP_TO_LEVEL[4]
  // Relics between two steps count as the lower one, which only overstates the cost a little
  const at = (level: number) => table[Math.floor(Math.min(level, maxLevel(relic)) / 3) * 3]
  return Math.max(0, at(to) - at(from))
}

export type LevelPlanInput = {
  relics: Relic[],
  // Wearing what is suggested for them
  demands: SalvageDemand[],
  profiles: Map<CharacterId, LoadoutProfile>,
  scenarios: BuildScenario[],
}

type Option = { advice: LevelAdvice, relic: Relic, priority: number }

/**
 * Which relics to level next, best use of relic EXP first.
 * A relic only gets here if it is part of the best build its character could have once everything is leveled, judged like the loadout suggestions.
 * Only relics of wanted sets count, as everything else gets replaced. Characters that nobody plays yet have to wait.
 */
export function planLeveling({ relics, demands, profiles, scenarios }: LevelPlanInput, limit = MAX_ADVICE): LevelAdvice[] {
  const used = demands.filter((demand) => demand.group === DemandGroup.USED && demand.weight > 0)
  const taken = new Set(used.flatMap((demand) => Object.values(demand.equipped).map((relic) => relic.id)))
  const loose = relics.filter((relic) => relic.grade === 5 && !relic.equippedBy && !taken.has(relic.id))
  const options = used
    .flatMap((demand) => planCharacter(demand, loose, profiles.get(demand.characterId), scenarios))
    .sort((a, b) => b.priority - a.priority)

  const usedRelics = new Set<RelicId>()
  const usedSlots = new Set<string>()
  const plan: LevelAdvice[] = []
  for (const { advice, relic } of options) {
    const slot = `${advice.characterId}|${relic.part}`
    if (plan.length >= limit) break
    if (usedRelics.has(advice.relicId) || usedSlots.has(slot)) continue
    usedRelics.add(advice.relicId)
    usedSlots.add(slot)
    plan.push(advice)
  }
  return plan
}

function planCharacter(demand: SalvageDemand, loose: Relic[], profile: LoadoutProfile | undefined, scenarios: BuildScenario[]): Option[] {
  // The last levels cost the most, so they only count on relics that have proven themselves. Others may fail their checks
  const proven = planBuild(demand, loose.filter((relic) => relic.enhance >= STAGES[0]), profile, scenarios)
  const hopeful = planBuild(demand, loose, profile, scenarios)
  return [
    ...proven.options,
    ...hopeful.options.filter(({ relic }) => relic.enhance < STAGES[0] && relic.id !== demand.equipped[relic.part]?.id),
    ...planStopgaps(demand, loose, hopeful.build, profile),
  ]
}

function planBuild(
  demand: SalvageDemand,
  loose: Relic[],
  profile: LoadoutProfile | undefined,
  scenarios: BuildScenario[],
): { build: Loadout, options: Option[] } {
  const { meta, equipped } = demand
  const isWanted = (relic: Relic) => relic.grade === 5 && getSetFactor(relic, demand.sets) !== OFF_SET_FACTOR && allowsMainStat(relic, demand, profile)
  const candidates = loose.filter(isWanted)
  const relicsById = new Map([...Object.values(equipped), ...candidates].map((relic) => [relic.id, relic]))

  // Relics that are worth leveling count as if they were finished, or anything would look better than a relic that is halfway there.
  // The others stay as they are. Otherwise the plan relies on stats, like Speed for a breakpoint, that never come
  const units = new Map([...relicsById].map(([id, relic]) => [id, isWanted(relic) ? finishedUnits(relic, meta) : relicUnits(relic, meta)]))
  const finished = new Map([...relicsById].map(([id, relic]) => [id, isWanted(relic) ? toStages(relic).finished : toBuildRelic(relic)]))
  const current: Loadout = {}
  for (const part of PartsArray) {
    if (equipped[part]) current[part] = finished.get(equipped[part].id)
  }
  const models = scenarios.filter(({ characterId }) => characterId === demand.characterId).map((scenario) => createStatBuildScore(scenario))
  const score = createLoadoutScore(demand, units, models, profile, current)
  const isWeaker = createWeakerCheck(demand, models, profile, current)
  const scoreAllowed = (option: Loadout) => isWeaker(option) ? 0 : score(option)
  const best = findBestBuild([...finished.values()], scoreAllowed, current).build
  const goal = dropSmallSwaps(best, current, scoreAllowed)

  const hasGap = PartsArray.some((part) => !current[part] && goal[part])
  const isBetter = hasGap || score(goal) / score(current) - 1 >= MIN_LOADOUT_GAIN
  const build = isBetter ? goal : current

  const options = PartsArray.flatMap((part): Option[] => {
    const relic = relicsById.get(build[part]?.id as RelicId)
    if (!relic || isFinished(relic) || !isWanted(relic)) return []
    return relic.id === equipped[part]?.id ? rateWorn(relic) : rateUpgrade(relic)
  })
  return { build, options }

  /** Tries many ways its remaining upgrades can go, in the build it is meant for. It only counts if it would be suggested even without other changes. */
  function rateUpgrade(relic: Relic): Option[] {
    const without = { ...build, [relic.part]: current[relic.part] }
    if (!without[relic.part]) delete without[relic.part]
    const before = score(without)
    const mainUnits = mainStatUnits(relic, meta)
    const random = createRandom(SEED)
    const outcomes = Array.from({ length: OUTCOMES }, (_, i) => {
      const outcome = simulateLeveling(relic, maxLevel(relic), random)
      const variant: BuildRelic = { ...toBuildRelic(outcome), id: `${relic.id}#${i}` as RelicId }
      const value = relicUnits(outcome, meta)
      units.set(variant.id, value)
      return { units: value - mainUnits, gain: scoreAllowed({ ...build, [relic.part]: variant }) / before - 1 }
    })
    const chance = outcomes.filter(({ gain }) => gain >= MIN_LOADOUT_GAIN).length / OUTCOMES
    if (chance < levelChanceAt(relic.enhance)) return []

    const stopPoints = computeStopPoints(computeRollOutlook(relic, meta, 1), unitsForGain(outcomes), levelChanceAt)
    const levelTo = Math.min(stopPoints[0]?.level ?? maxLevel(relic), nextStage(relic))
    const gain = outcomes.reduce((sum, outcome) => sum + Math.max(0, outcome.gain), 0) / OUTCOMES
    const isOpen = !current[relic.part]
    return [{
      relic,
      priority: demand.weight * Math.min(gain, 1) / expBetween(relic, relic.enhance, maxLevel(relic)),
      advice: {
        relicId: relic.id,
        characterId: demand.characterId,
        kind: isOpen ? LevelKind.OPEN_SLOT : LevelKind.UPGRADE,
        levelTo,
        goal: maxLevel(relic),
        stopPoints,
        gain: isOpen ? undefined : gain,
        chance,
        exp: expBetween(relic, relic.enhance, levelTo),
      },
    }]
  }

  function rateWorn(relic: Relic): Option[] {
    const now = toStages(relic).now
    const id = `${relic.id}#now` as RelicId
    units.set(id, relicUnits(relic, meta))
    const gain = score(build) / score({ ...build, [relic.part]: { ...now, id } }) - 1
    if (gain < MIN_WORN_GAIN) return []
    const levelTo = nextStage(relic)
    return [{
      relic,
      priority: demand.weight * gain / expBetween(relic, relic.enhance, maxLevel(relic)),
      advice: {
        relicId: relic.id,
        characterId: demand.characterId,
        kind: LevelKind.WORN,
        levelTo,
        goal: maxLevel(relic),
        stopPoints: [],
        gain,
        chance: 1,
        exp: expBetween(relic, relic.enhance, levelTo),
      },
    }]
  }
}

/** The substat units that best separate the outcomes that are worth it from those that aren't. */
function unitsForGain(outcomes: { units: number, gain: number }[]): number {
  const sorted = outcomes.slice().sort((a, b) => a.units - b.units)
  let correct = sorted.filter(({ gain }) => gain >= MIN_LOADOUT_GAIN).length
  let best = { correct, units: -Infinity }
  sorted.forEach(({ gain }, i) => {
    correct += gain >= MIN_LOADOUT_GAIN ? -1 : 1
    if (correct > best.correct) best = { correct, units: sorted[i + 1]?.units ?? Infinity }
  })
  return best.units
}

/** Energy ropes and the like: a few levels in any set beat an empty slot or a useless main stat until the right one drops. */
function planStopgaps(demand: SalvageDemand, loose: Relic[], build: Loadout, profile: LoadoutProfile | undefined): Option[] {
  return PartsArray.flatMap((part): Option[] => {
    const worn = demand.equipped[part]
    if ((worn && wantsMainStat(worn, demand.meta)) || (build[part] && build[part].id !== worn?.id)) return []
    const relic = loose
      .filter((option) => option.part === part && option.enhance < STOPGAP_LEVEL && allowsMainStat(option, demand, profile))
      .filter((option) => probabilityOfCorrectStat(part, option.main.stat) <= RARE_MAIN_STAT + 1e-9)
      .sort((a, b) => finishedUnits(b, demand.meta) - finishedUnits(a, demand.meta))[0]
    if (!relic) return []
    const exp = expBetween(relic, relic.enhance, STOPGAP_LEVEL)
    return [{
      relic,
      priority: demand.weight * STOPGAP_GAIN / exp,
      advice: {
        relicId: relic.id,
        characterId: demand.characterId,
        kind: LevelKind.MAIN_STAT,
        levelTo: STOPGAP_LEVEL,
        goal: STOPGAP_LEVEL,
        stopPoints: [],
        chance: 1,
        exp,
      },
    }]
  })
}

function nextStage(relic: Relic): number {
  return STAGES.find((level) => level > relic.enhance && level <= maxLevel(relic)) ?? maxLevel(relic)
}

/** Cheap levels for a relic that might be worth keeping for a character nobody plays yet. Null once the cheap levels are done. */
export function planTest(relic: Relic, meta: ScorerMetadata, demand: Pick<SalvageDemand, 'characterId'>, target: number, chance: number): LevelAdvice | null {
  if (relic.enhance >= TEST_LEVEL || relic.grade < 5) return null
  const outlook = computeRollOutlook(relic, meta, 1)
  const stopPoints = computeStopPoints(outlook, target, chanceAt).filter((stop) => stop.level <= TEST_LEVEL)
  const levelTo = stopPoints[0]?.level ?? TEST_LEVEL
  return {
    relicId: relic.id,
    characterId: demand.characterId,
    kind: LevelKind.TEST,
    levelTo,
    goal: TEST_LEVEL,
    stopPoints,
    chance,
    exp: expBetween(relic, relic.enhance, levelTo),
  }
}
