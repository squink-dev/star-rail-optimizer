import {
  type Parts,
  PartsArray,
} from 'lib/constants/constants'
import {
  BasicKey,
  BasicStatsArrayCore,
} from 'lib/optimization/basicStatsArray'
import { StatKey } from 'lib/optimization/engine/config/keys'
import { ComputedStatsContainer } from 'lib/optimization/engine/container/computedStatsContainer'
import {
  LOADOUT_STATS,
  type LoadoutStats,
  SalvageReason,
  type SalvageResult,
  SalvageVerdict,
} from 'lib/relics/salvage/salvageTypes'
import { applyScoringFunction } from 'lib/scoring/simScoringUtils'
import { initializeContextConditionals } from 'lib/simulations/contextConditionals'
import { simulateBuild } from 'lib/simulations/simulateBuild'
import type {
  RunStatSimulationsResult,
  SimulationRelicByPart,
} from 'lib/simulations/statSimulationTypes'
import type { CharacterId } from 'types/character'
import type {
  ScoringConfigType,
  SimulationMetadata,
} from 'types/metadata'
import type { OptimizerContext } from 'types/optimizer'
import type { RelicId } from 'types/relic'

// A relic is only worth keeping for a build if the character would lose more than this without it
export const BUILD_TOLERANCE = 0.02
const MAX_ROUNDS = 5
const CAVERN_PARTS: Parts[] = ['Head', 'Hands', 'Body', 'Feet']
const ORNAMENT_PARTS: Parts[] = ['PlanarSphere', 'LinkRope']

export type BuildRelic = {
  id: RelicId,
  part: Parts,
  set: string,
  condensedStats: [number, number][],
  // The verdict doesn't keep it yet
  atRisk: boolean,
}

/** One team character in one team, scored for one role. */
export type BuildScenario = {
  characterId: CharacterId,
  context: OptimizerContext,
  metadata: SimulationMetadata,
  configType: ScoringConfigType,
  // Relics only this character wears
  equipped: BuildRelic[],
}

export type BuildCheckInput = {
  scenarios: BuildScenario[],
  loose: BuildRelic[],
}

export type NeededRelic = {
  relicId: RelicId,
  characterId: CharacterId,
  gain: number,
}

type Build = Partial<Record<Parts, BuildRelic>>
export type BuildScore = (build: Build) => number

export function checkBuilds({ scenarios, loose }: BuildCheckInput): NeededRelic[] {
  const needed = new Map<RelicId, NeededRelic>()
  for (const scenario of scenarios) {
    // Relics already kept for an earlier character are safe to use here too
    const pool = [...scenario.equipped, ...loose].map((relic) => needed.has(relic.id) ? { ...relic, atRisk: false } : relic)
    for (const { relicId, gain } of findNeededRelics(pool, createBuildScore(scenario))) {
      needed.set(relicId, { relicId, characterId: scenario.characterId, gain })
    }
  }
  return [...needed.values()]
}

function createBuildScore(scenario: BuildScenario): BuildScore {
  const run = createSimulation(scenario)
  return (build) => run(build).simScore
}

export type StatBuildScore = {
  (build: Build): { score: number, basic: LoadoutStats, combat: LoadoutStats },
  configType: ScoringConfigType,
}

/** Also returns the character's stats with a build. Repeated builds are free. */
export function createStatBuildScore(scenario: BuildScenario): StatBuildScore {
  const run = createSimulation(scenario)
  const cache = new Map<string, ReturnType<StatBuildScore>>()
  const score = (build: Build) => {
    const key = buildKey(build)
    let value = cache.get(key)
    if (!value) {
      const { simScore, x } = run(build)
      value = {
        score: simScore,
        basic: Object.fromEntries(LOADOUT_STATS.map((stat) => [stat, x.c.a[BasicKey[stat]]])) as LoadoutStats,
        combat: Object.fromEntries(LOADOUT_STATS.map((stat) => [stat, x.getSelfValue(StatKey[stat])])) as LoadoutStats,
      }
      cache.set(key, value)
    }
    return value
  }
  return Object.assign(score, { configType: scenario.configType })
}

function createSimulation({ context, metadata, configType }: BuildScenario): (build: Build) => RunStatSimulationsResult {
  initializeContextConditionals(context)
  const stats = new BasicStatsArrayCore(false)
  const container = new ComputedStatsContainer()
  container.initializeArrays(context.maxContainerArrayLength, context)

  return (build) => {
    const relics = { ...build } as unknown as SimulationRelicByPart
    const result = simulateBuild(relics, context, stats, container) as unknown as RunStatSimulationsResult
    applyScoringFunction(result, metadata, true, false, context, configType)
    return result
  }
}

/** The fewest relics at risk that have to stay for the best build to lose no more than the tolerance. */
export function findNeededRelics(pool: BuildRelic[], scoreBuild: BuildScore): { relicId: RelicId, gain: number }[] {
  const score = cacheScores(scoreBuild)
  const safe = pool.filter((relic) => !relic.atRisk)
  const safeBest = findBestBuild(safe, score)
  const allBest = findBestBuild(pool, score, safeBest.build)
  const enough = allBest.score * (1 - BUILD_TOLERANCE)
  if (safeBest.score >= enough) return []

  let needed = Object.values(allBest.build).filter((relic) => relic.atRisk)
  const scoreWithout = (relic: BuildRelic) => findBestBuild([...safe, ...needed.filter((other) => other !== relic)], score, safeBest.build).score

  // Try to do without the least important ones first
  const byImportance = needed.map((relic) => ({ relic, score: scoreWithout(relic) })).sort((a, b) => b.score - a.score)
  for (const { relic } of byImportance) {
    if (scoreWithout(relic) >= enough) needed = needed.filter((other) => other !== relic)
  }

  return needed.map((relic) => {
    const without = scoreWithout(relic)
    return { relicId: relic.id, gain: without > 0 ? allBest.score / without - 1 : 1 }
  })
}

function buildKey(build: Build): string {
  return PartsArray.map((part) => build[part] ? `${build[part].id}/${build[part].set}` : '').join('|')
}

function cacheScores(scoreBuild: BuildScore): BuildScore {
  const cache = new Map<string, number>()
  return (build) => {
    const key = buildKey(build)
    let score = cache.get(key)
    if (score == null) {
      score = scoreBuild(build)
      cache.set(key, score)
    }
    return score
  }
}

/**
 * Finds a build close to the best one without trying every combination. A relic's set only matters through set bonuses,
 * so each round ranks the relics of a slot by stats alone, then tries every set combination with the best relic for it.
 */
export function findBestBuild(pool: BuildRelic[], score: BuildScore, start: Build = {}): { build: Build, score: number } {
  const byPart = Object.fromEntries(PartsArray.map((part) => [part, pool.filter((relic) => relic.part === part)])) as Record<Parts, BuildRelic[]>
  let best: { build: Build, score: number } = { build: start, score: score(start) }

  const consider = (build: Build) => {
    const value = score(build)
    if (value > best.score) best = { build, score: value }
  }

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const before = best.score
    for (const parts of [CAVERN_PARTS, ORNAMENT_PARTS]) {
      const base = best.build
      const ranked = parts.map((part) => rankBySet(byPart[part], (relic) => score({ ...base, [part]: { ...relic, set: '' } })))
      for (const picks of combineSets(ranked)) {
        const build = { ...base }
        parts.forEach((part, i) => {
          if (picks[i]) build[part] = picks[i]
        })
        consider(build)
      }
    }
    for (const part of PartsArray) {
      for (const relic of byPart[part]) consider({ ...best.build, [part]: relic })
    }
    if (best.score <= before) break
  }
  return best
}

type RankedSlot = { any?: BuildRelic, bySet: Map<string, BuildRelic> }

function rankBySet(relics: BuildRelic[], score: (relic: BuildRelic) => number): RankedSlot {
  const slot: RankedSlot = { bySet: new Map() }
  const ranked = relics.map((relic) => ({ relic, score: score(relic) })).sort((a, b) => b.score - a.score)
  for (const { relic } of ranked) {
    slot.any ??= relic
    if (!slot.bySet.has(relic.set)) slot.bySet.set(relic.set, relic)
  }
  return slot
}

/** No set, or one set in every slot, or for 4 slots any mix of 2-piece sets with the best other relics. */
function* combineSets(slots: RankedSlot[]): Generator<(BuildRelic | undefined)[]> {
  const free = slots.map((slot) => slot.any)
  yield free

  const sets = [...new Set(slots.flatMap((slot) => [...slot.bySet.keys()]))]
  for (const set of sets) {
    if (slots.every((slot) => slot.bySet.has(set))) yield slots.map((slot) => slot.bySet.get(set))
  }
  if (slots.length !== 4) return

  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const rest = [0, 1, 2, 3].filter((k) => k !== i && k !== j)
      const place = (picks: (BuildRelic | undefined)[], [a, b]: number[], set: string) =>
        picks.map((pick, k) => k === a || k === b ? slots[k].bySet.get(set) : pick)

      for (const first of sets) {
        if (!slots[i].bySet.has(first) || !slots[j].bySet.has(first)) continue
        const one = place(free, [i, j], first)
        yield one
        // Slot 0 is always in the first pair, so each mix comes up once
        if (i > 0) continue
        for (const second of sets) {
          if (second !== first && rest.every((k) => slots[k].bySet.has(second))) yield place(one, rest, second)
        }
      }
    }
  }
}

/** Keeps the relics that a build needs. */
export function applyBuildCheck(results: SalvageResult[], needed: NeededRelic[]): SalvageResult[] {
  const byId = new Map(needed.map((entry) => [entry.relicId, entry]))
  return results.map((result) => {
    const entry = byId.get(result.relicId)
    if (!entry || !isAtRisk(result.verdict)) return result
    return { ...result, verdict: SalvageVerdict.KEEP, reason: SalvageReason.BUILD, characterId: entry.characterId, buildGain: entry.gain }
  })
}

export function isAtRisk(verdict: SalvageVerdict): boolean {
  return verdict === SalvageVerdict.SALVAGE || verdict === SalvageVerdict.REVIEW
}
