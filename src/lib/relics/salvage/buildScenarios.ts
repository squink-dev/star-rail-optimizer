import { getCharacterConfig } from 'lib/conditionals/resolver/characterConfigRegistry'
import {
  DEFAULT_TEAM,
  type Parts,
  SubStatValues,
} from 'lib/constants/constants'
import { calculateTeammateSets } from 'lib/optimization/teammateSetUtils'
import { RelicFilters } from 'lib/relics/relicFilters'
import { calculateRelicMainStatValue } from 'lib/relics/relicUtils'
import {
  type BuildCheckInput,
  type BuildRelic,
  type BuildScenario,
  isAtRisk,
} from 'lib/relics/salvage/buildCheck'
import { MIN_GRADE } from 'lib/relics/salvage/evaluateSalvage'
import { getUsedCharacters } from 'lib/relics/salvage/salvageDemands'
import {
  type RelicSalvagerSession,
  type SalvageResult,
  SalvageVerdict,
} from 'lib/relics/salvage/salvageTypes'
import {
  GRADE_CONFIG,
  type ValidGrade,
} from 'lib/relics/scoring/scoringConstants'
import {
  CONFIG_DISPLAY_ORDER,
  hasConfig,
} from 'lib/scoring/scoringConfig'
import { BenchmarkSimulationOrchestrator } from 'lib/simulations/orchestrator/benchmarkSimulationOrchestrator'
import { resolveSimulationMetadata } from 'lib/simulations/orchestrator/runDpsScoreBenchmarkOrchestrator'
import { getScoringMetadata } from 'lib/stores/scoring/scoringStore'
import { clone } from 'lib/utils/objectUtils'
import { isFlat } from 'lib/utils/statUtils'
import type {
  Character,
  CharacterId,
} from 'types/character'
import type { Teammate } from 'types/form'
import type {
  Relic,
  RelicId,
} from 'types/relic'

export type BuildCheckSetup = {
  input: BuildCheckInput,
  // Characters in use that this app has no damage or support model for
  unsupported: CharacterId[],
}

/** Collects what is needed to look for the best build of every character in use with the relics nobody else wears. */
export function prepareBuildCheck(
  session: RelicSalvagerSession,
  characters: Character[],
  relicsById: Partial<Record<RelicId, Relic>>,
  results: SalvageResult[],
): BuildCheckSetup {
  const charactersById = new Map(characters.map((character) => [character.id, character]))
  const unsupported = new Set<CharacterId>()
  const scenarios: BuildScenario[] = []

  for (const { id, teammates: teammateIds } of getLineups(session, characters)) {
    const configTypes = CONFIG_DISPLAY_ORDER.filter((type) => hasConfig(getScoringMetadata(id), type))
    if (!configTypes.length) unsupported.add(id)

    const teammates = teammateIds.map((other) => toTeammate(other, charactersById.get(other), relicsById))
    const equipped = Object.values(charactersById.get(id)?.equipped ?? {}).flatMap((relicId) => {
      const relic = relicId ? relicsById[relicId] : undefined
      return relic ? [toBuildRelic(relic)] : []
    })

    for (const configType of configTypes) {
      const form = toTeammate(id, charactersById.get(id), relicsById)
      const simulation = resolveSimulationMetadata({ id, form }, configType, DEFAULT_TEAM)
      if (!simulation) continue
      if (teammates.length) simulation.teammates = teammates

      const orchestrator = new BenchmarkSimulationOrchestrator(clone(simulation))
      orchestrator.configType = configType
      orchestrator.setMetadata()
      orchestrator.setSimForm(form)
      orchestrator.applyConfigOverrides({ configType, simulation })
      orchestrator.setSimContext()
      // The clone drops functions, which can't be sent to a worker. The worker adds them again
      scenarios.push({ characterId: id, configType, metadata: clone(orchestrator.metadata), context: clone(orchestrator.context!), equipped })
    }
  }

  const loose = results.flatMap((result) => {
    const relic = relicsById[result.relicId]
    return relic && relic.grade >= MIN_GRADE ? [toBuildRelic(relic, result.verdict)] : []
  })
  return { input: { scenarios, loose }, unsupported: [...unsupported] }
}

/** Every team a character in use is on. Without one, they are checked with their default teammates. */
function getLineups(session: RelicSalvagerSession, characters: Character[]): { id: CharacterId, teammates: CharacterId[] }[] {
  const teams = session.teams.map((team) => team.filter((id): id is CharacterId => id != null))
  return getUsedCharacters(session, characters).flatMap((id) => {
    const lineups = teams.filter((team) => team.includes(id)).map((team) => ({ id, teammates: team.filter((other) => other !== id) }))
    return lineups.length ? lineups : [{ id, teammates: [] }]
  })
}

function toTeammate(id: CharacterId, character: Character | undefined, relicsById: Partial<Record<RelicId, Relic>>): Teammate {
  const form = character?.form
  const { teamRelicSet, teamOrnamentSet } = character ? calculateTeammateSets(character, relicsById) : {}
  return {
    characterId: id,
    characterEidolon: form?.characterEidolon ?? 0,
    characterEx: form?.characterEx ?? 0,
    lightCone: form?.lightCone ?? getCharacterConfig(id)!.defaultLightCone,
    lightConeSuperimposition: form?.lightConeSuperimposition ?? 1,
    teamRelicSet,
    teamOrnamentSet,
  } as Teammate
}

/** Main stats count at max level. Relics to level up also get the average of their remaining rolls. */
function toBuildRelic(relic: Relic, verdict?: SalvageVerdict): BuildRelic {
  const { maxEnhance } = GRADE_CONFIG[relic.grade as ValidGrade] ?? GRADE_CONFIG[5]
  const { stat } = relic.main
  const upgrades = verdict === SalvageVerdict.LEVEL ? Math.max(0, Math.ceil((maxEnhance - relic.enhance) / 3) - (4 - relic.substats.length)) : 0
  const substats = relic.substats.map((substat) => ({
    ...substat,
    value: substat.value + SubStatValues[substat.stat][relic.grade as ValidGrade].mid * upgrades / relic.substats.length,
  }))

  const leveled: Relic = {
    ...relic,
    substats,
    augmentedStats: {
      ...relic.augmentedStats,
      mainStat: stat,
      mainValue: calculateRelicMainStatValue(stat, relic.grade, maxEnhance) / (isFlat(stat) ? 1 : 100),
    },
  }
  RelicFilters.condenseRelicSubstatsForOptimizerSingle([leveled])

  return {
    id: relic.id,
    part: relic.part as Parts,
    set: relic.set,
    condensedStats: leveled.condensedStats!,
    atRisk: verdict != null && isAtRisk(verdict),
  }
}
