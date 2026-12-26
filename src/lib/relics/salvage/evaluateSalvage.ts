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
  type Strictness,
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
const STRICTNESS_STEP = 0.2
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
  if (group === DemandGroup.PLANNED) return applyStrictness(fit.planned, strictness)
  if (group === DemandGroup.UNOWNED) return applyStrictness(fit.tiers[tier ?? Tier.T0], strictness)
  // There is no reason to keep something worse than what a character nobody uses already wears
  if (group === DemandGroup.OWNED) return Math.max(applyStrictness(fit.tiers[tier ?? Tier.T0] - fit.ownedLeniency, strictness), equippedFit ?? 0)
  const wanted = equippedFit == null ? fit.usedMin : Math.min(fit.usedMax, Math.max(fit.usedMin, equippedFit - EQUIPPED_BAR_MARGIN))
  return applyStrictness(wanted, strictness)
}

/** Moves a bar by a share of the distance to 100. A flat step would push the high bars of low tiers out of reach. */
export function applyStrictness(bar: number, strictness: Strictness): number {
  return bar + strictness * STRICTNESS_STEP * (100 - bar)
}

/** Rolls this good are kept whatever the set, unless the character is in the lowest tier. */
export function getExceptionalTargets(ids: CharacterId[], getMeta: (id: CharacterId) => ScorerMetadata, fit: FitTargets): ExceptionalTarget[] {
  return ids.flatMap((id) => {
    const tier = getTier(id) ?? Tier.T0
    return tier === Tier.T5 ? [] : [{ meta: getMeta(id), minPct: Math.max(EXCEPTIONAL_PCT, fit.tiers[tier]) }]
  })
}

// floorFit is the fit the relic ends with even if every remaining roll is the worst one
// spare means the character has enough better relics for the same set, slot and main stat
type EvaluatedFit = RelicFit & { outlook: RollOutlook, floorFit: number, spare: boolean }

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

  const evaluated = loose.map((relic) => {
    return demands.map((demand, i): EvaluatedFit => {
      const outlook = computeRollOutlook(relic, demand.meta, ideals.get(relic, demand.meta))
      const setFactor = getSetFactor(relic, demand.sets)
      const equippedFit = equippedFits[i][relic.part]
      const bar = computeBar(demand, equippedFit, options)
      const target = Math.max(bar, equippedFit ?? 0, applyStrictness(MIN_LEVEL_TARGET, options.strictness))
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
        spare: false,
      }
    })
  })
  markSpares(loose, evaluated, options.fit)
  const results = loose.map((relic, i) => judge(relic, evaluated[i], options))

  const byId = new Map(results.map((result) => [result.relicId, result]))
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
  const strip = ({ outlook, floorFit, spare, ...fit }: EvaluatedFit): RelicFit => fit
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
  if (own.length && !isFinished(relic)) {
    const upgrade = best(own, 'upgradeChance')
    if (upgrade.upgradeChance >= options.minChance) return levelResult(upgrade)
  }

  const needed = ranked.filter((fit) => !fit.spare)
  for (const fits of [needed.filter((fit) => isActiveGroup(fit.group)), needed]) {
    if (!fits.length) continue
    const keep = best(fits, 'keepChance')
    if (keep.keepChance >= KEEP_CHANCE) return result(SalvageVerdict.KEEP, keep)
  }

  // Good enough for someone, but they have better ones
  const spare = ranked.find((fit) => fit.spare && fit.keepChance >= KEEP_CHANCE)
  if (needed.length) {
    const maybe = best(needed, 'keepChance')
    if (maybe.keepChance >= options.minChance) return result(SalvageVerdict.REVIEW, maybe)
    const closest = needed.find((fit) => isActiveGroup(fit.group)) ?? needed[0]
    if (!spare && isFinished(relic) && closest.averageFit >= closest.bar - REVIEW_MARGIN) return result(SalvageVerdict.REVIEW, closest)
  }
  if (spare) return { ...result(SalvageVerdict.SALVAGE, spare, SalvageReason.SPARE), spares: spareLimit(spare.group, options.fit) }
  return result(SalvageVerdict.SALVAGE, own[0] ?? ranked[0])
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

function spareLimit(group: DemandGroup, { spares }: FitTargets): number {
  if (group === DemandGroup.USED) return spares.used
  return group === DemandGroup.PLANNED ? spares.planned : spares.others
}

/**
 * Marks relics that a character has enough better ones than. Only relics that are good enough themselves count as better.
 * For characters the player plays they have to be better even with the worst rolls. For others the average is enough.
 */
function markSpares(relics: Relic[], evaluated: EvaluatedFit[][], targets: FitTargets) {
  const groups = new Map<string, number[]>()
  relics.forEach((relic, i) => {
    if (relic.grade < MIN_GRADE) return
    const key = `${relic.set}|${relic.part}|${relic.main.stat}`
    groups.set(key, [...(groups.get(key) ?? []), i])
  })

  for (const group of groups.values()) {
    evaluated[group[0]].forEach(({ group: demandGroup }, demand) => {
      const sureFit = (i: number) => isActiveGroup(demandGroup) ? evaluated[i][demand].floorFit : evaluated[i][demand].averageFit
      const good = group.filter((i) => evaluated[i][demand].keepChance >= KEEP_CHANCE)
      const isBetter = (other: number, i: number) => {
        if (other === i || sureFit(other) < evaluated[i][demand].averageFit) return false
        // Of two equal relics, the first one stays
        return sureFit(i) < evaluated[other][demand].averageFit || other < i
      }
      for (const i of group) {
        evaluated[i][demand].spare = good.filter((other) => isBetter(other, i)).length >= spareLimit(demandGroup, targets)
      }
    })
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
