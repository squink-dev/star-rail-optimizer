import {
  type MainStats,
  type Parts,
  PartsArray,
  Stats,
} from 'lib/constants/constants'
import { probabilityOfCorrectStat } from 'lib/relics/estTbp/estTbp'
import { Tier } from 'lib/relics/salvage/characterTiers'
import type { DropQuantiles } from 'lib/relics/salvage/dropQuantiles'
import { FARMING_DOMAINS } from 'lib/relics/salvage/farmingDomains'
import {
  finishedUnits,
  IdealScores,
  isFinished,
  mainStatUnits,
  maxLevel,
  setChange,
  substatUnits,
  wantsMainStat,
} from 'lib/relics/salvage/gearValue'
import {
  chanceAt,
  planTest,
  TEST_LEVEL,
} from 'lib/relics/salvage/levelPlan'
import {
  averageOutcome,
  chanceToReachUnits,
  computeRollOutlook,
  type RollOutlook,
} from 'lib/relics/salvage/rollOutlook'
import {
  DemandGroup,
  isActiveGroup,
  type LevelAdvice,
  type RelicFit,
  type SalvageDemand,
  type SalvageOptions,
  SalvageReason,
  type SalvageResult,
  SalvageVerdict,
  type Strictness,
  TierGroup,
} from 'lib/relics/salvage/salvageTypes'
import { computeFutureScores } from 'lib/relics/scoring/futureScore'
import {
  getSetFactor,
  OFF_SET_FACTOR,
  WANTED_SET_FACTOR,
} from 'lib/sets/recommendations/setPreferences'
import type {
  Relic,
  RelicId,
} from 'types/relic'

// Anything below has a lower cap on every stat and is outgrown quickly
const MIN_GRADE = 5
// Units (see gearValue.ts) that count as a clear difference. 5 units are about 1% of a character's damage
const CLEAR_WIN = 2
const CLOSE_CALL = 5
const CLOSE_CHANCE = 0.6
// Before that there is too little invested to think twice
const CLOSE_LEVEL = 9
const STRICTNESS_UNITS = 6
const SHARE_FACTOR: Record<Strictness, number> = { [-1]: 2, 0: 1, 1: 0.5 }
const FUTURE_FACTOR: Record<Strictness, number> = { [-1]: 1.5, 0: 1, 1: 0.6 }
const CHANCE_FACTOR: Record<Strictness, number> = { [-1]: 0.75, 0: 1, 1: 1.25 }
// A set that only comes as part of a 2-piece mix is easier to replace
const TWO_PIECE_SHARE = 0.5
// Rolls this good are kept even if there are enough
const EXCEPTIONAL_SHARE = 0.005
// Main stats that at most this share of drops for a slot have
const RARE_MAIN_STAT = 0.1
const SURE_CHANCE = 0.8
// Below that even the cheap levels are better spent elsewhere. The relic waits as it is
const MIN_TEST_CHANCE = 0.35

export type SalvageInput = {
  relics: Relic[],
  demands: SalvageDemand[],
  quantiles: DropQuantiles,
  // Relics picked by the loadout suggestions, with the character they are for
  reserved: Map<RelicId, SalvageDemand>,
  levelPlan: LevelAdvice[],
  keptRelicIds: RelicId[],
  savedBuildRelicIds: RelicId[],
  options: SalvageOptions,
}

type Judged = {
  demand: SalvageDemand,
  fit: RelicFit,
  // Substat units: what to reach, what to expect, and the worst that can happen
  target: number,
  average: number,
  floor: number,
  passes: boolean,
  close: boolean,
  // The character has enough better ones for the same set, slot and main stat
  spare: boolean,
  // There are enough better ones for characters nobody plays
  overLimit: boolean,
}

export function tierGroup(tier: Tier | undefined): TierGroup {
  if (!tier || tier === Tier.T0 || tier === Tier.T0_5) return TierGroup.TOP
  return tier === Tier.T1 || tier === Tier.T1_5 ? TierGroup.HIGH : TierGroup.LOW
}

/** How many good relics to keep for the same character, set, slot and main stat. */
export function copyLimit({ rules, strictness }: Pick<SalvageOptions, 'rules' | 'strictness'>): number {
  return Math.max(1, rules.copies - strictness)
}

/** How many relics to keep for characters nobody plays yet. */
export function futureLimit({ rules, strictness }: Pick<SalvageOptions, 'rules' | 'strictness'>): number {
  return Math.round(rules.future * FUTURE_FACTOR[strictness])
}

/** The share of drops (0-1) with the right set and main stat that is good enough for a character. */
export function keepShare({ group, tier }: Pick<SalvageDemand, 'group' | 'tier'>, { rules, strictness }: Pick<SalvageOptions, 'rules' | 'strictness'>): number {
  const share = isActiveGroup(group) ? rules.planned : rules.tiers[tierGroup(tier)]
  return Math.min(1, share * SHARE_FACTOR[strictness])
}

/** Judges every relic that nobody is wearing. Results are in the same order as the input. */
export function evaluateSalvage(input: SalvageInput): SalvageResult[] {
  const { relics, demands, quantiles, options } = input
  const loose = relics.filter((relic) => !relic.equippedBy)
  const ideals = new IdealScores()

  const judged = loose.map((relic) => demands.flatMap((demand) => judge(relic, demand, options, quantiles, ideals) ?? []))
  markSpares(loose, judged, copyLimit(options))
  limitFutureRelics(loose, judged, futureLimit(options))

  const advice = new Map(input.levelPlan.map((entry) => [entry.relicId, entry]))
  const results = loose.map((relic, i) => decide(relic, judged[i], demands, advice.get(relic.id), input.reserved.get(relic.id)))

  loose.forEach((relic, i) => {
    if (results[i].verdict === SalvageVerdict.SALVAGE && relic.grade >= MIN_GRADE && isNewSet(relic)) {
      results[i].verdict = SalvageVerdict.REVIEW
      results[i].reason = SalvageReason.NEW_SET
    }
    if (isExceptional(relic, demands, options, quantiles)) rescue(results[i], SalvageReason.EXCEPTIONAL)
  })
  protectRareMainStats(relics, demands, new Map(results.map((result) => [result.relicId, result])))

  const kept = new Set(input.keptRelicIds)
  const saved = new Set(input.savedBuildRelicIds)
  loose.forEach((relic, i) => {
    if (saved.has(relic.id)) rescue(results[i], SalvageReason.SAVED_BUILD)
    if (options.protectLocked && relic.locked) rescue(results[i], SalvageReason.LOCKED)
    if (kept.has(relic.id)) rescue(results[i], SalvageReason.MANUAL)
  })
  return results
}

/** Null if the relic can't be of any use to the character. */
function judge(relic: Relic, demand: SalvageDemand, options: SalvageOptions, quantiles: DropQuantiles, ideals: IdealScores): Judged | null {
  const { meta, group } = demand
  if (relic.grade < MIN_GRADE) return null
  const setFactor = getSetFactor(relic, demand.sets)
  const wantedSet = setFactor !== OFF_SET_FACTOR
  const wantedMain = wantsMainStat(relic, meta)
  const isUsed = group === DemandGroup.USED
  // A better one of a wanted set always comes along, so nothing with the wrong set or main stat is kept to grow into
  if (!wantedSet || !wantedMain) return null

  const outlook = computeRollOutlook(relic, meta, ideals.get(relic, meta))
  const average = substatUnits(outlook, relic, maxLevel(relic))
  const share = keepShare(demand, options) * (setFactor < WANTED_SET_FACTOR ? TWO_PIECE_SHARE : 1)
  const goodDrop = quantiles.unitsForBest(share, relic.main.stat, meta)
  const target = isUsed ? usedTarget(relic, demand, options, goodDrop) : futureTarget(relic, demand, goodDrop)

  const chance = chanceToReachUnits(outlook, target)
  const needed = isFinished(relic) ? 1 : Math.min(1, chanceAt(Math.floor(relic.enhance / 3) * 3) * CHANCE_FACTOR[options.strictness])
  const passes = chance > 0 && chance >= needed
  const almost = isFinished(relic) ? average >= target - CLOSE_CALL : relic.enhance >= CLOSE_LEVEL && chance >= needed * CLOSE_CHANCE

  return {
    demand,
    target,
    average,
    floor: floorUnits(outlook),
    passes,
    close: isUsed && !passes && almost,
    spare: false,
    overLimit: false,
    fit: {
      characterId: demand.characterId,
      group,
      wantedSet,
      wantedMain,
      currentPct: computeFutureScores(relic, meta, ideals.get(relic, meta), false).current,
      averagePct: averageOutcome(outlook),
      betterThan: quantiles.shareBelow(average, relic.main.stat, meta),
      chance,
    },
  }
}

/** A character in use needs relics that beat what they wear, so the target rises with their gear. */
function usedTarget(relic: Relic, demand: SalvageDemand, options: SalvageOptions, goodDrop: number): number {
  const worn = demand.equipped[relic.part]
  if (!worn) return 0
  const change = setChange(demand.equipped, relic, demand.sets)
  const margin = CLEAR_WIN + options.strictness * STRICTNESS_UNITS
  // A good piece of another wanted set is worth collecting, even if wearing it alone would break the current set
  const toBeat = finishedUnits(worn, demand.meta) - Math.max(0, change) + margin - mainStatUnits(relic, demand.meta)
  const wearsWanted = getSetFactor(worn, demand.sets) !== OFF_SET_FACTOR && wantsMainStat(worn, demand.meta)
  return wearsWanted ? toBeat : Math.min(toBeat, goodDrop)
}

/** For everyone else a relic has to be one of the better drops, and no worse than what they already wear. */
function futureTarget(relic: Relic, demand: SalvageDemand, goodDrop: number): number {
  const worn = demand.group === DemandGroup.OWNED ? demand.equipped[relic.part] : undefined
  if (!worn || getSetFactor(worn, demand.sets) === OFF_SET_FACTOR) return goodDrop
  return Math.max(goodDrop, finishedUnits(worn, demand.meta) - mainStatUnits(relic, demand.meta))
}

function floorUnits(outlook: RollOutlook): number {
  return Math.min(...outlook.branches.map(({ base, lines }) => base + outlook.rolls * (lines.length ? Math.min(...lines.map((line) => line.low)) : 0)))
}

/**
 * Marks relics that a character has enough better ones than. A finished relic only makes way for others that are certain to be better,
 * so a fresh drop with a nice average never pushes out something that already turned out well.
 */
function markSpares(relics: Relic[], judged: Judged[][], limit: number) {
  const groups = new Map<string, { index: number, entry: Judged }[]>()
  relics.forEach((relic, index) => {
    for (const entry of judged[index]) {
      if (!entry.passes && !entry.close) continue
      const { characterId, group } = entry.demand
      // For someone in use only the next upgrade matters, whatever set it is. For others any of their sets could be the one
      const key = group === DemandGroup.USED
        ? `${characterId}|${entry.fit.wantedSet}|${relic.part}`
        : `${characterId}|${relic.set}|${relic.part}|${relic.main.stat}`
      const members = groups.get(key)
      if (members) members.push({ index, entry })
      else groups.set(key, [{ index, entry }])
    }
  })

  for (const group of groups.values()) {
    // One relic of an unwanted set is enough to fill a slot for now
    const { fit, demand } = group[0].entry
    const copies = !fit.wantedSet ? 1 : (demand.group === DemandGroup.USED ? Math.max(1, limit - 1) : limit)
    for (const { index, entry } of group) {
      const finished = isFinished(relics[index])
      const better = group.filter((other) => {
        if (other.index === index || !other.entry.passes) return false
        const value = finished ? other.entry.floor : other.entry.average
        return value > entry.average || (value === entry.average && other.index < index)
      })
      entry.spare = better.length >= copies
    }
  }
}

/**
 * Relics for characters nobody plays yet would pile up without end, as there is always another character and another set.
 * So of those that passed their test, or that aren't worth one, only the best stay.
 */
function limitFutureRelics(relics: Relic[], judged: Judged[][], limit: number) {
  const tested = relics.flatMap((relic, i) => {
    const entries = judged[i].filter((entry) => entry.passes && !entry.spare)
    const awaitsTest = relic.enhance < TEST_LEVEL && entries.some(({ fit }) => fit.chance >= MIN_TEST_CHANCE)
    if (awaitsTest || !entries.length || entries.some(({ demand }) => isActiveGroup(demand.group))) return []
    return [{ entries, value: Math.max(...entries.map(({ fit }) => fit.betterThan)) }]
  })
  tested.sort((a, b) => b.value - a.value)
    .slice(limit)
    .forEach(({ entries }) => entries.forEach((entry) => entry.overLimit = true))
}

function decide(
  relic: Relic,
  judged: Judged[],
  demands: SalvageDemand[],
  advice: LevelAdvice | undefined,
  reservedFor: SalvageDemand | undefined,
): SalvageResult {
  const ranked = judged.slice().sort((a, b) => b.fit.chance - a.fit.chance || b.fit.betterThan - a.fit.betterThan)
  const result = (verdict: SalvageVerdict, reason: SalvageReason, entry?: Pick<Judged, 'demand'>): SalvageResult => ({
    relicId: relic.id,
    verdict,
    reason,
    characterId: entry?.demand.characterId,
    fits: ranked.map(({ fit }) => fit),
  })

  if (relic.grade < MIN_GRADE) return result(SalvageVerdict.SALVAGE, SalvageReason.LOW_RARITY)
  if (advice) return { ...result(SalvageVerdict.LEVEL, SalvageReason.UPGRADE), characterId: advice.characterId, advice }
  if (reservedFor) {
    return result(SalvageVerdict.KEEP, reservedFor.group === DemandGroup.USED ? SalvageReason.LOADOUT : SalvageReason.RESERVED, { demand: reservedFor })
  }
  if (!demands.length) return result(SalvageVerdict.REVIEW, SalvageReason.NO_CHARACTERS)

  const passing = ranked.filter((entry) => entry.passes && !entry.spare && !entry.overLimit)
  const best = passing.find(({ demand }) => isActiveGroup(demand.group)) ?? passing[0]
  if (best) {
    if (isFinished(relic)) return result(SalvageVerdict.KEEP, best.demand.group === DemandGroup.USED ? SalvageReason.BACKUP : SalvageReason.GOOD, best)
    // No test needed if it is almost certain to work out. It waits until the slot is next in line
    const isSure = isActiveGroup(best.demand.group) && best.fit.chance >= SURE_CHANCE
    const test = relic.enhance < TEST_LEVEL && !isSure && best.fit.chance >= MIN_TEST_CHANCE
      ? planTest(relic, best.demand.meta, best.demand, best.target, best.fit.chance)
      : null
    return test
      ? { ...result(SalvageVerdict.LEVEL, SalvageReason.TEST, best), advice: test }
      : result(SalvageVerdict.KEEP, SalvageReason.PROMISING, best)
  }

  const close = ranked.find((entry) => entry.close && !entry.spare)
  if (close) return result(SalvageVerdict.REVIEW, SalvageReason.CLOSE, close)
  const surplus = ranked.find((entry) => entry.overLimit) ?? ranked.find((entry) => entry.passes || entry.close)
  if (surplus) return result(SalvageVerdict.SALVAGE, surplus.overLimit ? SalvageReason.LIMIT : SalvageReason.SPARE, surplus)
  return result(SalvageVerdict.SALVAGE, SalvageReason.WEAK, ranked[0])
}

function rescue(result: SalvageResult, reason: SalvageReason, characterId?: SalvageResult['characterId']) {
  // Relics to level, or kept for a better reason, stay as they are
  if (result.verdict !== SalvageVerdict.SALVAGE && result.verdict !== SalvageVerdict.REVIEW) return
  result.verdict = SalvageVerdict.KEEP
  result.reason = reason
  result.characterId = characterId
}

const KNOWN_SETS = new Set<string>(FARMING_DOMAINS.flatMap((domain) => domain.sets))

/** Sets newer than the lists in this app: nobody is known to want them yet, which says nothing about how good they are. */
function isNewSet(relic: Relic): boolean {
  return !KNOWN_SETS.has(relic.set)
}

function isExceptional(relic: Relic, demands: SalvageDemand[], options: SalvageOptions, quantiles: DropQuantiles): boolean {
  if (relic.grade < 5) return false
  const share = EXCEPTIONAL_SHARE * SHARE_FACTOR[options.strictness]
  return demands.some(({ meta, group, tier, sets }) => {
    if (!isActiveGroup(group) && tierGroup(tier) === TierGroup.LOW) return false
    if (!wantsMainStat(relic, meta) || getSetFactor(relic, sets) === OFF_SET_FACTOR) return false
    return substatUnits(computeRollOutlook(relic, meta, 1), relic, maxLevel(relic)) >= quantiles.unitsForBest(share, relic.main.stat, meta)
  })
}

/** Speed boots, Energy ropes and the like are so rare that the last ones stay, however bad their substats are. */
function protectRareMainStats(relics: Relic[], demands: SalvageDemand[], results: Map<RelicId, SalvageResult>) {
  for (const part of PartsArray) {
    for (const main of rareMainStats(part, demands)) {
      const matching = relics.filter((relic) => relic.part === part && relic.main.stat === main && relic.grade >= MIN_GRADE)
      const wanting = demands.filter((demand) => demand.meta.parts[part].includes(main))
      // One in stock, or one for everybody in use or planned who still needs it
      const missing = wanting.filter(({ group, equipped, meta }) => isActiveGroup(group) && !(equipped[part] && wantsMainStat(equipped[part], meta)))
      const isSafe = (relic: Relic) => {
        const verdict = results.get(relic.id)?.verdict
        return verdict == null || verdict === SalvageVerdict.KEEP || verdict === SalvageVerdict.LEVEL
      }
      const stock = matching.filter((relic) => isSafe(relic) && !wanting.some((demand) => demand.equipped[part]?.id === relic.id)).length
      const byValue = (relic: Relic) => Math.max(...wanting.map((demand) => finishedUnits(relic, demand.meta)))
      matching
        .filter((relic) => !isSafe(relic))
        .sort((a, b) => byValue(b) - byValue(a))
        .slice(0, Math.max(0, Math.max(1, missing.length) - stock))
        .forEach((relic) => rescue(results.get(relic.id)!, SalvageReason.LAST_MAIN_STAT, missing[0]?.characterId))
    }
  }
}

function rareMainStats(part: Parts, demands: SalvageDemand[]): MainStats[] {
  const wanted = new Set(demands.flatMap((demand) => demand.meta.parts[part] ?? []) as MainStats[])
  return [...wanted].filter((main) => {
    const chance = probabilityOfCorrectStat(part, main)
    return chance > 0 && (chance <= RARE_MAIN_STAT || main === Stats.BE)
  })
}
