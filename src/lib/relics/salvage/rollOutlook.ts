import {
  type SubStats,
  SubStatValues,
} from 'lib/constants/constants'
import { substatLineWeight } from 'lib/relics/estTbp/estTbp'
import type { StopPoint } from 'lib/relics/salvage/salvageTypes'
import {
  GRADE_CONFIG,
  type ValidGrade,
} from 'lib/relics/scoring/scoringConstants'
import {
  getEffectiveSubstatAccessors,
  hasMainStat,
} from 'lib/relics/scoring/substatScoring'
import type { ScorerMetadata } from 'lib/relics/scoring/types'
import type { Relic } from 'types/relic'

// Weighted roll values are summed on this grid. A 5★ relic is worth about 58 units at best, so rounding stays under 0.3%
const GRID = 0.05
const EPSILON = 1e-9
// A substat is worth hoping for if it is at least half as good as the relic's best one
const GOOD_STAT_RATIO = 0.5

type LineRolls = { stat: SubStats, low: number, mid: number, high: number }

/** One way the hidden substats can turn out. */
type Branch = {
  probability: number,
  // Weighted value before any further upgrade
  base: number,
  lines: LineRolls[],
  revealed: SubStats[],
}

export type RollOutlook = {
  rolls: number,
  hiddenLines: number,
  // Weighted value of the substats that are already visible
  knownBase: number,
  branches: Branch[],
  toPct: (raw: number) => number,
  levelUps: number,
  maxEnhance: number,
}

// tails[n][k]: chance that n upgrades add up to at least k grid steps
const tailCache = new Map<string, Float64Array[]>()
const MAX_CACHED_LINES = 20000

function getTail(lines: LineRolls[], rolls: number): Float64Array {
  const steps = lines
    .flatMap((line) => [line.low, line.mid, line.high])
    .map((value) => Math.round(value / GRID))
    .sort((a, b) => a - b)
  const key = steps.join(',')

  let tails = tailCache.get(key)
  if (!tails) {
    if (tailCache.size >= MAX_CACHED_LINES) tailCache.clear()
    tails = buildTails(steps)
    tailCache.set(key, tails)
  }
  return tails[rolls]
}

function buildTails(steps: number[]): Float64Array[] {
  const maxStep = steps[steps.length - 1]
  const tails: Float64Array[] = []
  let distribution = new Float64Array([1])

  for (let rolls = 0; rolls <= 5; rolls++) {
    const tail = new Float64Array(distribution.length + 1)
    for (let i = distribution.length - 1; i >= 0; i--) tail[i] = tail[i + 1] + distribution[i]
    tails.push(tail)

    const next = new Float64Array(distribution.length + maxStep)
    for (let i = 0; i < distribution.length; i++) {
      if (distribution[i] === 0) continue
      for (const step of steps) next[i + step] += distribution[i] / steps.length
    }
    distribution = next
  }
  return tails
}

function chanceOfAtLeast(lines: LineRolls[], rolls: number, amount: number): number {
  const steps = Math.ceil(amount / GRID - 0.5 - EPSILON)
  if (steps <= 0) return 1
  if (rolls === 0 || lines.length === 0) return 0
  const tail = getTail(lines, rolls)
  return steps < tail.length ? tail[steps] : 0
}

export function computeRollOutlook(relic: Relic, meta: ScorerMetadata, idealScore: number): RollOutlook {
  const grade = (GRADE_CONFIG[relic.grade as ValidGrade] ? relic.grade : 5) as ValidGrade
  const { maxEnhance, maxMainstat } = GRADE_CONFIG[grade]
  const { contribution } = getEffectiveSubstatAccessors(meta, relic.main.stat)

  let deduction = 0
  if (hasMainStat(relic.part)) {
    const weight = meta.parts[relic.part].includes(relic.main.stat) ? 1 : (meta.stats[relic.main.stat] ?? 0)
    deduction = (weight - 1) * maxMainstat
  }
  const usable = Number.isFinite(idealScore) && idealScore > 0

  const toLine = (stat: SubStats): LineRolls => ({
    stat,
    low: SubStatValues[stat][grade].low * contribution(stat),
    mid: SubStatValues[stat][grade].mid * contribution(stat),
    high: SubStatValues[stat][grade].high * contribution(stat),
  })

  const known = relic.previewSubstats.length > 0 ? relic.substats.concat(relic.previewSubstats) : relic.substats
  const levelUps = Math.max(0, Math.ceil((maxEnhance - relic.enhance) / 3))
  const rolls = Math.max(0, levelUps - (4 - relic.substats.length))
  const hiddenLines = Math.min(levelUps, Math.max(0, 4 - known.length))

  const knownBase = known.reduce((sum, substat) => sum + substat.value * contribution(substat.stat), 0)
  let branches: Branch[] = [{
    probability: 1,
    base: knownBase,
    lines: known.map((substat) => toLine(substat.stat)),
    revealed: [],
  }]

  for (let i = 0; i < hiddenLines; i++) {
    branches = branches.flatMap((branch) => revealLine(branch, relic, meta, toLine))
  }

  return {
    rolls,
    hiddenLines,
    knownBase,
    branches,
    toPct: (raw) => usable ? Math.max(0, (raw + deduction) * 100 / idealScore) : 0,
    levelUps,
    maxEnhance,
  }
}

function revealLine(branch: Branch, relic: Relic, meta: ScorerMetadata, toLine: (stat: SubStats) => LineRolls): Branch[] {
  const taken = new Set<string>([relic.main.stat, ...branch.lines.map((line) => line.stat)])
  const candidates = meta.sortedSubstats.map(([stat]) => stat).filter((stat) => !taken.has(stat))
  const totalWeight = candidates.reduce((sum, stat) => sum + substatLineWeight(stat), 0)

  return candidates.flatMap((stat) => {
    const line = toLine(stat)
    const probability = branch.probability * substatLineWeight(stat) / totalWeight / 3
    return [line.low, line.mid, line.high].map((value) => ({
      probability,
      base: branch.base + value,
      lines: [...branch.lines, line],
      revealed: [...branch.revealed, stat],
    }))
  })
}

/** Chance that the weighted sum of the substats reaches `target` once fully leveled. */
export function chanceToReachUnits(outlook: RollOutlook, target: number): number {
  if (target === Infinity) return 0
  return outlook.branches.reduce(
    (sum, branch) => sum + branch.probability * chanceOfAtLeast(branch.lines, outlook.rolls, target - branch.base),
    0,
  )
}

export function averageOutcome(outlook: RollOutlook): number {
  const raw = outlook.branches.reduce((sum, branch) => {
    const perRoll = branch.lines.reduce((total, line) => total + line.mid, 0) / Math.max(1, branch.lines.length)
    return sum + branch.probability * (branch.base + outlook.rolls * perRoll)
  }, 0)
  return outlook.toPct(raw)
}

/** Average gain over `target` units and average cost, if leveling stops as soon as a check fails. */
export function expectLeveling(
  outlook: RollOutlook,
  target: number,
  chanceAt: (level: number) => number,
  costOf: (fromLevel: number, toLevel: number) => number,
): { gain: number, cost: number } {
  const { rolls, levelUps, maxEnhance, branches } = outlook
  if (levelUps === 0) return { gain: 0, cost: 0 }
  const revealUps = levelUps - rolls
  const levelAfter = (levelUp: number) => maxEnhance - 3 * (levelUps - levelUp)

  let gain = 0
  let cost = costOf(levelAfter(0), levelAfter(revealUps))
  for (const { probability, base, lines } of branches) {
    if (revealUps > 0 && chanceOfAtLeast(lines, rolls, target - base) < chanceAt(levelAfter(revealUps))) continue
    const steps = lines.flatMap((line) => [line.low, line.mid, line.high]).map((value) => Math.round(value / GRID))
    const maxStep = Math.max(...steps)
    let distribution = new Float64Array([probability])
    for (let done = 1; done <= rolls; done++) {
      const reached = distribution.reduce((sum, value) => sum + value, 0)
      cost += reached * costOf(levelAfter(revealUps + done - 1), levelAfter(revealUps + done))
      const next = new Float64Array(distribution.length + maxStep)
      for (let i = 0; i < distribution.length; i++) {
        if (distribution[i] === 0) continue
        for (const step of steps) next[i + step] += distribution[i] / steps.length
      }
      if (done < rolls) {
        const needed = requiredGain(lines, rolls - done, target - base, chanceAt(levelAfter(revealUps + done)))
        next.fill(0, 0, Math.min(next.length, Math.max(0, Math.ceil(needed / GRID - EPSILON))))
      }
      distribution = next
    }
    for (let i = 0; i < distribution.length; i++) gain += distribution[i] * Math.max(0, base + i * GRID - target)
  }
  return { gain, cost }
}

/** Lowest value gained so far that still leaves `minChance` to reach the target with the rolls left. */
export function requiredGain(lines: LineRolls[], rollsLeft: number, missing: number, minChance: number): number {
  const tail = getTail(lines, rollsLeft)
  let steps = tail.length - 1
  while (steps > 0 && tail[steps] < minChance - EPSILON) steps--
  return missing - steps * GRID
}

/**
 * Where to check a relic on its way to `target` units of substats, and what it needs there to go on.
 * `chanceAt` is the lowest chance worth paying for at a level: the later levels cost far more.
 */
export function computeStopPoints(outlook: RollOutlook, target: number, chanceAt: (level: number) => number): StopPoint[] {
  const { rolls, levelUps, maxEnhance, hiddenLines } = outlook
  if (target === Infinity || levelUps === 0) return []

  const revealUps = levelUps - rolls
  const levelAfter = (levelUp: number) => maxEnhance - 3 * (levelUps - levelUp)

  if (hiddenLines > 0) {
    const chances = new Map<SubStats, { reached: number, total: number }>()
    for (const branch of outlook.branches) {
      const reached = chanceOfAtLeast(branch.lines, rolls, target - branch.base)
      for (const stat of branch.revealed) {
        const entry = chances.get(stat) ?? { reached: 0, total: 0 }
        entry.reached += branch.probability * reached
        entry.total += branch.probability
        chances.set(stat, entry)
      }
    }
    const goodStats = [...chances].filter(([, x]) => x.reached / x.total >= chanceAt(levelAfter(revealUps))).map(([stat]) => stat)
    // Nothing to check if every substat is fine
    return goodStats.length === chances.size ? [] : [{ type: 'reveal', level: levelAfter(revealUps), goodStats }]
  }

  const { base, lines } = outlook.branches[0]
  const bestMid = Math.max(...lines.map((line) => line.mid))
  const good = lines.filter((line) => line.mid > 0 && line.mid >= bestMid * GOOD_STAT_RATIO)
  const rest = lines.filter((line) => !good.includes(line))
  const mean = (group: LineRolls[]) => group.length ? group.reduce((sum, line) => sum + line.mid, 0) / group.length : 0
  const goodMean = mean(good)
  const restMean = mean(rest)
  const worstRoll = Math.min(...lines.map((line) => line.low))

  const stopPoints: StopPoint[] = []
  for (let done = 1; done < rolls; done++) {
    const level = levelAfter(revealUps + done)
    const gain = requiredGain(lines, rolls - done, target - base, chanceAt(level))
    // Skip checks that can't fail
    if (gain <= done * worstRoll + EPSILON) continue
    let minGoodRolls = 0
    while (minGoodRolls < done && minGoodRolls * goodMean + (done - minGoodRolls) * restMean < gain - EPSILON) minGoodRolls++

    stopPoints.push({
      type: 'rolls',
      level,
      minGoodRolls,
      rollsDone: done,
      goodStats: good.map((line) => line.stat),
    })
  }
  return stopPoints
}
