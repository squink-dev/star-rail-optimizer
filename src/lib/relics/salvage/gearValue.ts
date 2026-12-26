import {
  type MainStats,
  Parts,
  PartsArray,
  PERCENT_TO_FLAT_STAT,
  type StatsValues,
} from 'lib/constants/constants'
import {
  computeRollOutlook,
  type RollOutlook,
} from 'lib/relics/salvage/rollOutlook'
import type { SalvageDemand } from 'lib/relics/salvage/salvageTypes'
import { computeOptimalScore } from 'lib/relics/scoring/optimalScore'
import {
  FLAT_STAT_SCALING,
  GRADE_CONFIG,
  type ValidGrade,
} from 'lib/relics/scoring/scoringConstants'
import type { ScorerMetadata } from 'lib/relics/scoring/types'
import {
  isOrnamentPart,
  type SetPreference,
} from 'lib/sets/recommendations/setPreferences'
import type {
  SetsOrnaments,
  SetsRelics,
} from 'lib/sets/setConfigRegistry'
import type { Relic } from 'types/relic'

/**
 * Everything is measured in the units of the app's relic score: a maxed 5★ main stat is 64.8 and perfect substats are about 58.
 * One unit is worth roughly 0.2% of a character's damage, measured with the damage model on 10 characters.
 * On the same scale a 4-piece or ornament bonus came out at 8-17% and 8-19%, about as much as one main stat.
 */
const FOUR_PIECE_UNITS = 64
const TWO_PIECE_UNITS = 22
const ORNAMENT_UNITS = 54
// Pieces towards a bonus that isn't active yet still count a little, or no character could ever start a new set
const FOUR_PIECE_PROGRESS = [0, 5, TWO_PIECE_UNITS, 31, FOUR_PIECE_UNITS]
const TWO_PIECE_PROGRESS = [0, 5, TWO_PIECE_UNITS]
const ORNAMENT_PROGRESS = [0, 12, ORNAMENT_UNITS]

// Share of the main stat a relic has at +0, and how much each level adds
const MAIN_STAT_BASE: Record<number, number> = { 5: 0.16, 4: 0.192 }

export type Loadout = Partial<Record<Parts, Pick<Relic, 'set'>>>

/** Optimal scores repeat across relics with the same slot and main stat. */
export class IdealScores {
  private cache = new Map<string, number>()

  get(relic: Pick<Relic, 'part' | 'main'>, meta: ScorerMetadata): number {
    const key = `${meta.greedyHash}|${relic.part}|${relic.main.stat}`
    let score = this.cache.get(key)
    if (score == null) {
      score = meta.sortedSubstats[0]?.[1] ? computeOptimalScore(relic.part, relic.main.stat, meta) : Infinity
      this.cache.set(key, score)
    }
    return score
  }
}

export function maxLevel(relic: Pick<Relic, 'grade'>): number {
  return GRADE_CONFIG[relic.grade as ValidGrade]?.maxEnhance ?? 15
}

export function isFinished(relic: Pick<Relic, 'grade' | 'enhance'>): boolean {
  return relic.enhance >= maxLevel(relic)
}

export function wantsMainStat(relic: Pick<Relic, 'part' | 'main'>, meta: ScorerMetadata): boolean {
  if (relic.part === Parts.Head || relic.part === Parts.Hands) return true
  return meta.parts[relic.part].includes(relic.main.stat)
}

export function mainStatShare(relic: Pick<Relic, 'grade'>, level: number): number {
  const base = MAIN_STAT_BASE[relic.grade] ?? 0.2
  return base + (1 - base) * Math.min(1, level / maxLevel(relic))
}

export function mainStatUnits(relic: Pick<Relic, 'part' | 'main' | 'grade'>, meta: ScorerMetadata, level = maxLevel(relic)): number {
  const { maxMainstat } = GRADE_CONFIG[relic.grade as ValidGrade] ?? GRADE_CONFIG[5]
  return maxMainstat * mainStatWeight(relic, meta) * mainStatShare(relic, level)
}

function mainStatWeight({ part, main }: Pick<Relic, 'part' | 'main'>, meta: ScorerMetadata): number {
  if (part === Parts.Head || part === Parts.Hands) {
    // A flat main stat is worth as much as the weight of its percentage stat, scaled down like flat substats
    const percent = (Object.entries(PERCENT_TO_FLAT_STAT) as [StatsValues, StatsValues][]).find(([, flat]) => flat === main.stat)?.[0]
    return percent ? (meta.stats[percent] ?? 0) * FLAT_STAT_SCALING[main.stat as keyof typeof FLAT_STAT_SCALING] : 0
  }
  return meta.parts[part].includes(main.stat) ? 1 : (meta.stats[main.stat as MainStats] ?? 0)
}

/** Weighted substats. Averages over what the remaining upgrades up to `level` can do. */
export function substatUnits(outlook: RollOutlook, relic: Pick<Relic, 'enhance'>, level: number): number {
  const ups = Math.max(0, Math.min(outlook.levelUps, Math.ceil((level - relic.enhance) / 3)))
  const rolls = Math.max(0, ups - (outlook.levelUps - outlook.rolls))
  // Before its hidden substat shows up, a relic only has what is already there
  if (ups === 0 && outlook.hiddenLines) return outlook.knownBase
  return outlook.branches.reduce((sum, { probability, base, lines }) => {
    const perRoll = lines.reduce((total, line) => total + line.mid, 0) / Math.max(1, lines.length)
    return sum + probability * (base + rolls * perRoll)
  }, 0)
}

/** What a relic gives a character at a level, without set bonuses. */
export function relicUnits(relic: Relic, meta: ScorerMetadata, level: number = relic.enhance, outlook = computeRollOutlook(relic, meta, 1)): number {
  return mainStatUnits(relic, meta, level) + substatUnits(outlook, relic, level)
}

/** What the set bonuses of a loadout are worth, for the sets the character wants. */
export function setUnits(loadout: Loadout, sets: SetPreference): number {
  const relicCounts = new Map<string, number>()
  const ornamentCounts = new Map<string, number>()
  for (const part of PartsArray) {
    const set = loadout[part]?.set
    if (!set) continue
    const counts = isOrnamentPart(part) ? ornamentCounts : relicCounts
    counts.set(set, (counts.get(set) ?? 0) + 1)
  }

  let ornament = 0
  for (const [set, count] of ornamentCounts) {
    if (sets.ornaments.includes(set as SetsOrnaments)) ornament = Math.max(ornament, ORNAMENT_PROGRESS[count])
  }

  let fourPiece = 0
  let twoPieces = 0
  for (const [set, count] of relicCounts) {
    const isFourPiece = sets.fourPiece.includes(set as SetsRelics)
    if (isFourPiece) fourPiece = Math.max(fourPiece, FOUR_PIECE_PROGRESS[count])
    if (isFourPiece || sets.twoPiece.includes(set as SetsRelics)) twoPieces += TWO_PIECE_PROGRESS[Math.min(2, count)]
  }
  return ornament + Math.max(fourPiece, twoPieces)
}

/** How much a character's set bonuses change when one relic is replaced. */
export function setChange(loadout: Loadout, relic: Pick<Relic, 'part' | 'set'>, sets: SetPreference): number {
  return setUnits({ ...loadout, [relic.part]: relic }, sets) - setUnits(loadout, sets)
}

/** What a relic is worth on average once it is fully leveled. */
export function finishedUnits(relic: Relic, meta: ScorerMetadata): number {
  return relicUnits(relic, meta, maxLevel(relic))
}

/** What a finished relic has to be worth on its own to match the one in its slot, set bonuses included. */
export function unitsToBeat(demand: Pick<SalvageDemand, 'meta' | 'sets' | 'equipped'>, relic: Relic): number {
  const worn = demand.equipped[relic.part]
  return (worn ? finishedUnits(worn, demand.meta) : 0) - setChange(demand.equipped, relic, demand.sets)
}
