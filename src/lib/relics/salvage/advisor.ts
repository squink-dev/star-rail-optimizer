import {
  applyBuildCheck,
  type BuildScenario,
  checkBuilds,
  isAtRisk,
} from 'lib/relics/salvage/buildCheck'
import { DropQuantiles } from 'lib/relics/salvage/dropQuantiles'
import { evaluateSalvage } from 'lib/relics/salvage/evaluateSalvage'
import { planFarming } from 'lib/relics/salvage/farmingPlan'
import { planLeveling } from 'lib/relics/salvage/levelPlan'
import {
  type LoadoutProfile,
  suggestLoadouts,
} from 'lib/relics/salvage/loadouts'
import type { RelicStages } from 'lib/relics/salvage/relicStages'
import {
  type FarmingPlan,
  type LevelAdvice,
  type LoadoutSuggestion,
  type SalvageDemand,
  type SalvageOptions,
  SalvageReason,
  type SalvageResult,
  SalvageVerdict,
} from 'lib/relics/salvage/salvageTypes'
import type { CharacterId } from 'types/character'
import type {
  Relic,
  RelicId,
} from 'types/relic'

// Relics to level that are this likely to work out count as worn when planning what to farm
const COUNT_ON_CHANCE = 0.8

export type AdvisorInput = {
  relics: Relic[],
  stages: Map<RelicId, RelicStages>,
  demands: SalvageDemand[],
  scenarios: BuildScenario[],
  profiles: Map<CharacterId, LoadoutProfile>,
  keptRelicIds: RelicId[],
  savedBuildRelicIds: RelicId[],
  options: SalvageOptions,
}

export type AdvisorOutput = {
  loadouts: LoadoutSuggestion[],
  levelPlan: LevelAdvice[],
  results: SalvageResult[],
  farming: FarmingPlan,
}

/**
 * Everything the app advises, in the order the steps build on each other: what to wear now, what to level next, what to keep, and what to farm.
 * Each step counts on the one before, so a relic that sits unused in the inventory is never farmed for again.
 */
export function advise(input: AdvisorInput): AdvisorOutput {
  const { relics, stages, scenarios, profiles, options } = input
  const loadouts = suggestLoadouts({
    relics,
    buildRelics: new Map([...stages].map(([id, { now }]) => [id, now])),
    demands: input.demands,
    profiles,
    scenarios,
  })
  const { demands, reserved } = loadouts

  const quantiles = new DropQuantiles()
  const levelPlan = planLeveling({ relics, demands, profiles, scenarios })
  const results = evaluateSalvage({
    relics,
    demands,
    quantiles,
    reserved,
    levelPlan,
    keptRelicIds: input.keptRelicIds,
    savedBuildRelicIds: input.savedBuildRelicIds,
    options,
  })

  const loose = results.flatMap(({ relicId, verdict, reason }) => {
    const stage = stages.get(relicId)
    if (!stage || reason === SalvageReason.LOW_RARITY) return []
    // Relics that aren't worth leveling have to help as they are
    if (isAtRisk(verdict)) return [{ ...stage.now, atRisk: true }]
    return [verdict === SalvageVerdict.LEVEL ? stage.finished : stage.maxed]
  })
  const needed = checkBuilds({ scenarios, loose })

  return {
    loadouts: loadouts.suggestions,
    levelPlan,
    results: applyBuildCheck(results, needed),
    farming: planFarming(wearLeveled(demands, levelPlan, relics), relics.filter((relic) => !relic.equippedBy)),
  }
}

/** What characters wear once the relics to level are done, so that neither farming nor crafting replaces a relic that is already there. */
export function wearLeveled(demands: SalvageDemand[], levelPlan: LevelAdvice[], relics: Relic[]): SalvageDemand[] {
  const relicsById = new Map(relics.map((relic) => [relic.id, relic]))
  return demands.map((demand) => {
    const leveled = levelPlan
      .filter(({ characterId, chance }) => characterId === demand.characterId && chance >= COUNT_ON_CHANCE)
      .flatMap(({ relicId }) => relicsById.get(relicId) ?? [])
    if (!leveled.length) return demand
    return { ...demand, equipped: { ...demand.equipped, ...Object.fromEntries(leveled.map((relic) => [relic.part, relic])) } }
  })
}
