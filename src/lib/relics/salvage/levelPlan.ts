import {
  isFinished,
  mainStatUnits,
  maxLevel,
  relicUnits,
  setChange,
  unitsToBeat,
  wantsMainStat,
} from 'lib/relics/salvage/gearValue'
import {
  chanceToReachUnits,
  computeRollOutlook,
  computeStopPoints,
  expectLeveling,
} from 'lib/relics/salvage/rollOutlook'
import {
  DemandGroup,
  isActiveGroup,
  type LevelAdvice,
  LevelKind,
  type SalvageDemand,
} from 'lib/relics/salvage/salvageTypes'
import type { ScorerMetadata } from 'lib/relics/scoring/types'
import {
  getSetFactor,
  OFF_SET_FACTOR,
} from 'lib/sets/recommendations/setPreferences'
import type { Relic } from 'types/relic'

/** Relic EXP to a level, from the game's data. */
const EXP_TO_LEVEL: Record<number, Record<number, number>> = {
  5: { 0: 0, 3: 2400, 6: 7500, 9: 17500, 12: 37000, 15: 76000 },
  4: { 0: 0, 3: 1800, 6: 5600, 9: 13000, 12: 27500 },
}

const MAX_ADVICE = 8
// The later levels cost far more, so they need better odds
const CHANCE_AT: Record<number, number> = { 0: 0.2, 3: 0.2, 6: 0.3, 9: 0.45, 12: 0.65 }
// The last levels cost the most, so even a sure upgrade stops here first to see whether something else needs the EXP more
const STAGES = [9, 12, 15]
// Under this an upgrade isn't worth the materials. About 1% of the character's damage
const MIN_GAIN = 5
// A relic counts as better if it wins by at least this much
const CLEAR_WIN = 2
export const TEST_LEVEL = 6

export function chanceAt(level: number): number {
  return CHANCE_AT[level] ?? 0
}

export function expBetween(relic: Pick<Relic, 'grade'>, from: number, to: number): number {
  const table = EXP_TO_LEVEL[relic.grade] ?? EXP_TO_LEVEL[4]
  // Relics between two steps count as the lower one, which only overstates the cost a little
  const at = (level: number) => table[Math.floor(Math.min(level, maxLevel(relic)) / 3) * 3]
  return Math.max(0, at(to) - at(from))
}

/** Substat units that make a relic one of the better drops for a character. */
export type GoodDrop = (relic: Relic, demand: SalvageDemand) => number

type Option = { advice: LevelAdvice, demand: SalvageDemand, relic: Relic, priority: number }

/**
 * Which relics to level next, best use of relic EXP first. Every pick raises what the next one for that slot has to beat,
 * so a slot only shows up once, and a relic that suits several characters goes to whoever gains the most.
 */
export function planLeveling(loose: Relic[], demands: SalvageDemand[], goodDrop: GoodDrop, limit = MAX_ADVICE): LevelAdvice[] {
  const active = demands.filter((demand) => isActiveGroup(demand.group) && demand.weight > 0)
  const unfinished = loose.filter((relic) => relic.grade >= 4 && !isFinished(relic))
  const options = active.flatMap((demand) => {
    const suggested = Object.values(demand.equipped).filter((relic): relic is Relic => !!relic && !isFinished(relic))
    const ids = new Set(suggested.map((relic) => relic.id))
    return [
      ...suggested.map((relic) => rateWorn(relic, demand)),
      ...unfinished.filter((relic) => !ids.has(relic.id)).map((relic) => rateLoose(relic, demand, goodDrop)),
    ]
  }).filter((option): option is Option => option != null).sort((a, b) => b.priority - a.priority)

  const usedRelics = new Set<string>()
  const usedSlots = new Set<string>()
  const plan: LevelAdvice[] = []
  for (const { advice, demand, relic } of options) {
    const slot = `${demand.characterId}|${relic.part}`
    if (plan.length >= limit) break
    if (usedRelics.has(relic.id) || usedSlots.has(slot)) continue
    usedRelics.add(relic.id)
    usedSlots.add(slot)
    plan.push(advice)
  }
  return plan
}

/** A relic the character wears, or should wear, can only get better. */
function rateWorn(relic: Relic, demand: SalvageDemand): Option | null {
  const outlook = computeRollOutlook(relic, demand.meta, 1)
  const now = relicUnits(relic, demand.meta, relic.enhance, outlook)
  const steps = nextLevels(relic).map((level) => {
    const gain = relicUnits(relic, demand.meta, level, outlook) - now
    return { level, gain, exp: expBetween(relic, relic.enhance, level) }
  })
  const best = steps.filter(({ gain }) => gain >= MIN_GAIN).sort((a, b) => b.gain / b.exp - a.gain / a.exp)[0]
  if (!best) return null
  return {
    demand,
    relic,
    priority: demand.weight * best.gain / best.exp,
    advice: {
      relicId: relic.id,
      characterId: demand.characterId,
      kind: LevelKind.WORN,
      levelTo: best.level,
      goal: maxLevel(relic),
      stopPoints: [],
      chance: 1,
      exp: best.exp,
    },
  }
}

function rateLoose(relic: Relic, demand: SalvageDemand, goodDrop: GoodDrop): Option | null {
  const { meta } = demand
  if (!wantsMainStat(relic, meta)) return null
  const isPlanned = demand.group === DemandGroup.PLANNED
  // Stopgaps are for characters that fight today
  if (isPlanned && (relic.grade < 5 || getSetFactor(relic, demand.sets) === OFF_SET_FACTOR)) return null
  const outlook = computeRollOutlook(relic, meta, 1)
  const toBeat = unitsToBeat(demand, relic)
  const isOpen = !demand.equipped[relic.part] && !isPlanned
  const wanted = toBeat + CLEAR_WIN - mainStatUnits(relic, meta)
  const target = isPlanned ? Math.max(wanted, goodDrop(relic, demand)) : wanted
  const chance = chanceToReachUnits(outlook, target)

  if (isOpen) {
    // The main stat alone is worth it, so there is nothing to check on the way
    const now = relicUnits(relic, meta, relic.enhance, outlook)
    const levelTo = nextStage(relic)
    const gain = relicUnits(relic, meta, levelTo, outlook) - now + setChange(demand.equipped, relic, demand.sets)
    const exp = expBetween(relic, relic.enhance, levelTo)
    if (gain < MIN_GAIN) return null
    return {
      demand,
      relic,
      priority: demand.weight * gradeFactor(relic) * gain / exp,
      advice: { relicId: relic.id, characterId: demand.characterId, kind: LevelKind.OPEN_SLOT, levelTo, goal: maxLevel(relic), stopPoints: [], chance: 1, exp },
    }
  }

  if (chance < chanceAt(Math.floor(relic.enhance / 3) * 3)) return null
  const { gain, cost } = expectLeveling(outlook, target - CLEAR_WIN, chanceAt, (from, to) => expBetween(relic, from, to))
  // The average includes the failures, so compare the gain if it works out
  if (cost <= 0 || gain / chance < MIN_GAIN) return null
  const stopPoints = computeStopPoints(outlook, target, chanceAt)
  const levelTo = Math.min(stopPoints[0]?.level ?? maxLevel(relic), nextStage(relic))
  return {
    demand,
    relic,
    priority: demand.weight * gradeFactor(relic) * gain / cost,
    advice: {
      relicId: relic.id,
      characterId: demand.characterId,
      kind: LevelKind.UPGRADE,
      levelTo,
      goal: maxLevel(relic),
      stopPoints,
      chance,
      exp: expBetween(relic, relic.enhance, levelTo),
    },
  }
}

/** 4★ relics are cheap to level but soon replaced. */
function gradeFactor(relic: Relic): number {
  return relic.grade < 5 ? 0.5 : 1
}

function nextStage(relic: Relic): number {
  return STAGES.find((level) => level > relic.enhance && level <= maxLevel(relic)) ?? maxLevel(relic)
}

function nextLevels(relic: Relic): number[] {
  return [3, 6, 9, 12, 15].filter((level) => level > relic.enhance && level <= maxLevel(relic))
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
