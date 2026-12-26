import {
  type MainStats,
  Parts,
} from 'lib/constants/constants'
import {
  getTier,
  Tier,
} from 'lib/relics/salvage/characterTiers'
import {
  averageOutcome,
  chanceToReach,
  computeRollOutlook,
  computeStopPoints,
  type RollOutlook,
} from 'lib/relics/salvage/rollOutlook'
import {
  DemandGroup,
  type FitTargets,
  isActiveGroup,
  type RelicFit,
  type SalvageDemand,
  type SalvageOptions,
  SalvageReason,
  type SalvageResult,
  SalvageVerdict,
} from 'lib/relics/salvage/salvageTypes'
import { computeFutureScores } from 'lib/relics/scoring/futureScore'
import { computeOptimalScore } from 'lib/relics/scoring/optimalScore'
import { GRADE_CONFIG } from 'lib/relics/scoring/scoringConstants'
import type { ScorerMetadata } from 'lib/relics/scoring/types'
import {
  getSetFactor,
  WANTED_SET_FACTOR,
} from 'lib/sets/recommendations/setPreferences'
import type { CharacterId } from 'types/character'
import type {
  Relic,
  RelicId,
} from 'types/relic'

const EQUIPPED_BAR_MARGIN = 5
// Beating a bad relic is not enough reason to spend materials
export const MIN_LEVEL_TARGET = 40
// Below this a relic doesn't count as usable
const MIN_USABLE_FIT = 20
const KEEP_CHANCE = 0.5
const REVIEW_MARGIN = 10
const EXCEPTIONAL_PCT = 80
const DUPLICATE_COUNT = 3
export const MIN_GRADE = 4

export type ExceptionalTarget = { meta: ScorerMetadata, minPct: number }

export type SalvageInput = {
  relics: Relic[],
  demands: SalvageDemand[],
  exceptional: ExceptionalTarget[],
  keptRelicIds: RelicId[],
  savedBuildRelicIds: RelicId[],
  options: SalvageOptions,
}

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

export function isFinished(relic: Relic): boolean {
  return relic.enhance >= (GRADE_CONFIG[relic.grade as keyof typeof GRADE_CONFIG]?.maxEnhance ?? 15)
}

export function averageFit(relic: Relic, demand: SalvageDemand, ideals: IdealScores): number {
  const outlook = computeRollOutlook(relic, demand.meta, ideals.get(relic, demand.meta))
  return averageOutcome(outlook) * getSetFactor(relic, demand.sets)
}

export function computeBar(
  { group, tier }: Pick<SalvageDemand, 'group' | 'tier'>,
  equippedFit: number | undefined,
  options: Pick<SalvageOptions, 'fit' | 'strictness'>,
): number {
  const { fit, strictness } = options
  const base = () => {
    if (group === DemandGroup.PLANNED) return fit.planned
    if (group !== DemandGroup.USED) return fit.tiers[tier ?? Tier.T0]
    return equippedFit == null ? fit.usedMin : Math.min(fit.usedMax, Math.max(fit.usedMin, equippedFit - EQUIPPED_BAR_MARGIN))
  }
  return Math.min(100, base() + strictness)
}

/** Rolls this good are kept whatever the set, unless the character is in the lowest tier. */
export function getExceptionalTargets(ids: CharacterId[], getMeta: (id: CharacterId) => ScorerMetadata, fit: FitTargets): ExceptionalTarget[] {
  return ids.flatMap((id) => {
    const tier = getTier(id) ?? Tier.T0
    return tier === Tier.T5 ? [] : [{ meta: getMeta(id), minPct: Math.max(EXCEPTIONAL_PCT, fit.tiers[tier]) }]
  })
}

// floorFit is the fit the relic ends with even if every remaining roll is the worst one
type EvaluatedFit = RelicFit & { outlook: RollOutlook, floorFit: number }

function floorOutcome(outlook: RollOutlook): number {
  return outlook.toPct(Math.min(...outlook.branches.map((branch) => {
    const worstRoll = branch.lines.length ? Math.min(...branch.lines.map((line) => line.low)) : 0
    return branch.base + outlook.rolls * worstRoll
  })))
}

/** Judges every relic that nobody is wearing. Results are in the same order as the input. */
export function evaluateSalvage(input: SalvageInput): SalvageResult[] {
  const { relics, demands, options } = input
  const ideals = new IdealScores()
  const kept = new Set(input.keptRelicIds)
  const saved = new Set(input.savedBuildRelicIds)

  const equippedFits = demands.map((demand) => {
    const fits: Partial<Record<Parts, number>> = {}
    for (const [part, relic] of Object.entries(demand.equipped) as [Parts, Relic | undefined][]) {
      if (relic) fits[part] = averageFit(relic, demand, ideals)
    }
    return fits
  })

  const loose = relics.filter((relic) => !relic.equippedBy)
  const fitsByRelic = new Map<RelicId, EvaluatedFit[]>()

  const results = loose.map((relic): SalvageResult => {
    const fits = demands.map((demand, i): EvaluatedFit => {
      const outlook = computeRollOutlook(relic, demand.meta, ideals.get(relic, demand.meta))
      const setFactor = getSetFactor(relic, demand.sets)
      const equippedFit = equippedFits[i][relic.part]
      const bar = computeBar(demand, equippedFit, options)
      const target = Math.max(bar, equippedFit ?? 0, MIN_LEVEL_TARGET + options.strictness)
      const known = outlook.branches.length === 1 ? outlook.branches[0].base : undefined
      return {
        characterId: demand.characterId,
        group: demand.group,
        setFactor,
        currentFit: (known == null ? currentPotential(relic, demand.meta, ideals) : outlook.toPct(known)) * setFactor,
        averageFit: averageOutcome(outlook) * setFactor,
        floorFit: floorOutcome(outlook) * setFactor,
        bar,
        target,
        keepChance: chanceToReach(outlook, bar / setFactor),
        upgradeChance: chanceToReach(outlook, target / setFactor),
        outlook,
      }
    })
    fitsByRelic.set(relic.id, fits)
    return judge(relic, fits, options)
  })

  const byId = new Map(results.map((result) => [result.relicId, result]))
  if (options.suggestDuplicates) markDuplicates(loose, fitsByRelic, byId)
  if (options.protectLastUsable) protectLastUsable(relics, demands, byId, ideals)

  loose.forEach((relic, i) => {
    const result = results[i]
    if (result.verdict !== SalvageVerdict.LEVEL && relic.grade >= MIN_GRADE && isExceptional(relic, input.exceptional, ideals)) {
      protect(result, SalvageReason.EXCEPTIONAL)
    }
    if (saved.has(relic.id)) protect(result, SalvageReason.SAVED_BUILD)
    if (options.protectLocked && relic.locked) protect(result, SalvageReason.LOCKED)
    if (kept.has(relic.id)) protect(result, SalvageReason.MANUAL)
  })

  return results
}

function currentPotential(relic: Relic, meta: ScorerMetadata, ideals: IdealScores): number {
  return computeFutureScores(relic, meta, ideals.get(relic, meta), false).current
}

function judge(relic: Relic, fits: EvaluatedFit[], options: SalvageOptions): SalvageResult {
  const strip = ({ outlook, floorFit, ...fit }: EvaluatedFit): RelicFit => fit
  const ranked = fits.slice().sort((a, b) => (b.averageFit - b.bar) - (a.averageFit - a.bar))
  const result = (verdict: SalvageVerdict, fit?: EvaluatedFit, reason = SalvageReason.FIT): SalvageResult => ({
    relicId: relic.id,
    verdict,
    reason,
    characterId: fit?.characterId,
    fits: ranked.map(strip),
    stopPoints: [],
  })
  const levelResult = (fit: EvaluatedFit): SalvageResult => {
    const stopPoints = computeStopPoints(fit.outlook, fit.target / fit.setFactor, options.minChance)
    return { ...result(SalvageVerdict.LEVEL, fit), levelTo: stopPoints[0]?.level ?? fit.outlook.maxEnhance, stopPoints }
  }

  if (!ranked.length) return result(SalvageVerdict.REVIEW)
  if (relic.grade < MIN_GRADE) return result(SalvageVerdict.SALVAGE, ranked[0], SalvageReason.LOW_RARITY)

  const best = (list: EvaluatedFit[], key: 'keepChance' | 'upgradeChance') => list.reduce((a, b) => b[key] > a[key] ? b : a)

  // Characters the player doesn't play can save a relic, but are no reason to spend materials on it
  const own = ranked.filter((fit) => isActiveGroup(fit.group))
  if (own.length) {
    const upgrade = best(own, 'upgradeChance')
    if (!isFinished(relic) && upgrade.upgradeChance >= options.minChance) return levelResult(upgrade)
    const keep = best(own, 'keepChance')
    if (keep.keepChance >= KEEP_CHANCE) return result(SalvageVerdict.KEEP, keep)
  }

  const keep = best(ranked, 'keepChance')
  if (keep.keepChance >= KEEP_CHANCE) return result(SalvageVerdict.KEEP, keep)
  if (keep.keepChance >= options.minChance) return result(SalvageVerdict.REVIEW, keep)
  const closest = own[0] ?? ranked[0]
  if (isFinished(relic) && closest.averageFit >= closest.bar - REVIEW_MARGIN) return result(SalvageVerdict.REVIEW, closest)
  return result(SalvageVerdict.SALVAGE, closest)
}

function protect(result: SalvageResult, reason: SalvageReason) {
  // Protected relics can still be worth leveling
  if (result.verdict !== SalvageVerdict.LEVEL) {
    result.verdict = SalvageVerdict.KEEP
    result.characterId = undefined
  }
  result.reason = reason
}

function isExceptional(relic: Relic, targets: ExceptionalTarget[], ideals: IdealScores): boolean {
  return targets.some(({ meta, minPct }) => computeFutureScores(relic, meta, ideals.get(relic, meta), false).average >= minPct)
}

/** A relic is a duplicate if enough others like it are sure to be at least as good for everyone it matters to. */
function markDuplicates(relics: Relic[], fitsByRelic: Map<RelicId, EvaluatedFit[]>, results: Map<RelicId, SalvageResult>) {
  const groups = new Map<string, Relic[]>()
  for (const relic of relics) {
    if (relic.grade < MIN_GRADE) continue
    const key = `${relic.set}|${relic.part}|${relic.main.stat}`
    groups.set(key, [...(groups.get(key) ?? []), relic])
  }

  for (const group of groups.values()) {
    // Worst first, and only count relics that are still there, so a tie never marks the whole group
    const total = (relic: Relic) => fitsByRelic.get(relic.id)!.reduce((sum, fit) => sum + fit.averageFit, 0)
    const remaining = group.slice().sort((a, b) => total(a) - total(b))
    for (const relic of remaining.slice()) {
      const fits = fitsByRelic.get(relic.id)!
      const matters = fits.map((fit) => isActiveGroup(fit.group) || fit.averageFit >= fit.bar)
      const better = remaining.filter((other) =>
        other !== relic && fitsByRelic.get(other.id)!.every((fit, i) => !matters[i] || fit.floorFit >= fits[i].averageFit)
      )
      const result = results.get(relic.id)!
      if (result.verdict === SalvageVerdict.LEVEL || !fits.length || better.length < DUPLICATE_COUNT) continue
      remaining.splice(remaining.indexOf(relic), 1)
      result.verdict = SalvageVerdict.SALVAGE
      result.reason = SalvageReason.DUPLICATE
      result.stopPoints = []
    }
  }
}

function wantsRelic(relic: Relic, demand: SalvageDemand): boolean {
  return getSetFactor(relic, demand.sets) >= WANTED_SET_FACTOR && wantsMainStat(relic, demand)
}

function wantsMainStat(relic: Relic, demand: SalvageDemand): boolean {
  if (relic.part === Parts.Head || relic.part === Parts.Hands) return true
  return (demand.meta.parts[relic.part] as MainStats[]).includes(relic.main.stat)
}

/**
 * For characters in use or planned, keep the best relic with a wanted set and main stat in each slot
 * they have not filled with one yet. A character in use wearing nothing in a slot can use any set until then.
 */
function protectLastUsable(relics: Relic[], demands: SalvageDemand[], results: Map<RelicId, SalvageResult>, ideals: IdealScores) {
  for (const demand of demands) {
    if (!isActiveGroup(demand.group)) continue
    for (const part of Object.values(Parts)) {
      const equipped = demand.equipped[part]
      if (equipped && wantsRelic(equipped, demand)) continue

      const usable = (wants: typeof wantsRelic) =>
        relics
          .filter((relic) => relic.part === part && relic.grade >= MIN_GRADE && !relic.equippedBy && wants(relic, demand))
          .map((relic) => ({ relic, fit: averageFit(relic, demand, ideals) }))
          .filter(({ relic, fit }) => fit >= MIN_USABLE_FIT * getSetFactor(relic, demand.sets))
          .sort((a, b) => b.fit - a.fit)

      let options = usable(wantsRelic)
      if (!options.length && !equipped && demand.group === DemandGroup.USED) options = usable(wantsMainStat)
      if (!options.length) continue

      const result = results.get(options[0].relic.id)!
      if (result.verdict === SalvageVerdict.LEVEL || (result.verdict === SalvageVerdict.KEEP && result.reason === SalvageReason.FIT)) continue
      protect(result, SalvageReason.LAST_USABLE)
      result.characterId = demand.characterId
    }
  }
}
