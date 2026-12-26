import { getCharacterConfig } from 'lib/conditionals/resolver/characterConfigRegistry'
import {
  Constants,
  DEFAULT_TEAM,
  SubStatValues,
} from 'lib/constants/constants'
import { calculateTeammateSets } from 'lib/optimization/teammateSetUtils'
import { RelicFilters } from 'lib/relics/relicFilters'
import { calculateRelicMainStatValue } from 'lib/relics/relicUtils'
import type { RelicStages } from 'lib/relics/salvage/advisor'
import type {
  BuildRelic,
  BuildScenario,
} from 'lib/relics/salvage/buildCheck'
import type { LoadoutProfile } from 'lib/relics/salvage/loadouts'
import { getUsedCharacters } from 'lib/relics/salvage/salvageDemands'
import {
  LOADOUT_STATS,
  type LoadoutStats,
  type RelicSalvagerSession,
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
import type {
  Form,
  Teammate,
} from 'types/form'
import type {
  Relic,
  RelicId,
} from 'types/relic'

export type BuildSetup = {
  scenarios: BuildScenario[],
  profiles: Map<CharacterId, LoadoutProfile>,
  // Characters in use that this app has no damage or support model for
  unsupported: CharacterId[],
}

/** Collects what is needed to look for the best build of every character in use. */
export function prepareBuilds(
  session: Pick<RelicSalvagerSession, 'usedCharacters' | 'teams'>,
  characters: Character[],
  relicsById: Partial<Record<RelicId, Relic>>,
): BuildSetup {
  const charactersById = new Map(characters.map((character) => [character.id, character]))
  const unsupported = new Set<CharacterId>()
  const profiles = new Map<CharacterId, LoadoutProfile>()
  const scenarios: BuildScenario[] = []

  for (const { id, teammates: teammateIds } of getLineups(session, characters)) {
    const configTypes = CONFIG_DISPLAY_ORDER.filter((type) => hasConfig(getScoringMetadata(id), type))
    if (!configTypes.length) unsupported.add(id)

    const teammates = teammateIds.map((other) => toTeammate(other, charactersById.get(other), relicsById))
    const profile = toProfile(charactersById.get(id)?.form)
    if (profile) profiles.set(id, profile)
    const equipped = Object.values(charactersById.get(id)?.equipped ?? {}).flatMap((relicId) => {
      const relic = relicId ? relicsById[relicId] : undefined
      return relic ? [toStages(relic).maxed] : []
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

  return { scenarios, profiles, unsupported: [...unsupported] }
}

/** The team of every character in use. Without one, the teammates picked in the optimizer count, and otherwise the default ones. */
function getLineups(
  session: Pick<RelicSalvagerSession, 'usedCharacters' | 'teams'>,
  characters: Character[],
): { id: CharacterId, teammates: CharacterId[] }[] {
  const charactersById = new Map(characters.map((character) => [character.id, character]))
  return getUsedCharacters(session, characters).map((id) => {
    const team = session.teams.find((members) => members.includes(id)) ?? []
    const teammates = team.filter((other): other is CharacterId => other != null && other !== id)
    if (teammates.length) return { id, teammates }
    const form = charactersById.get(id)?.form
    const saved = [form?.teammate0, form?.teammate1, form?.teammate2].flatMap((teammate) => teammate?.characterId ?? [])
    return { id, teammates: saved.length === 3 ? saved : [] }
  })
}

const MAIN_STAT_FILTERS = { Body: 'mainBody', Feet: 'mainFeet', PlanarSphere: 'mainPlanarSphere', LinkRope: 'mainLinkRope' } as const
const STAT_LIMITS: Record<keyof LoadoutStats, [min: keyof Form, max: keyof Form] | null> = {
  HP: ['minHp', 'maxHp'],
  ATK: ['minAtk', 'maxAtk'],
  DEF: ['minDef', 'maxDef'],
  SPD: ['minSpd', 'maxSpd'],
  CR: ['minCr', 'maxCr'],
  CD: ['minCd', 'maxCd'],
  BE: ['minBe', 'maxBe'],
  EHR: ['minEhr', 'maxEhr'],
  RES: ['minRes', 'maxRes'],
  ERR: ['minErr', 'maxErr'],
  OHB: null,
}

/** The filters the player saved for a character in the optimizer. */
function toProfile(form: Form | undefined): LoadoutProfile | null {
  if (!form) return null
  return {
    mains: Object.fromEntries(Object.entries(MAIN_STAT_FILTERS).map(([part, key]) => [part, form[key] ?? []])),
    relicSets: form.relicSets ?? [],
    ornamentSets: form.ornamentSets ?? [],
    inCombat: form.statDisplay !== 'base',
    limits: LOADOUT_STATS.flatMap((stat) => {
      const keys = STAT_LIMITS[stat]
      if (!keys) return []
      const min = (form[keys[0]] as number | undefined) || 0
      const max = (form[keys[1]] as number | undefined) || Constants.MAX_INT
      return min > 0 || max < Constants.MAX_INT ? [{ stat, min, max }] : []
    }),
  }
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

export function toStages(relic: Relic): RelicStages {
  const { maxEnhance } = GRADE_CONFIG[relic.grade as ValidGrade] ?? GRADE_CONFIG[5]
  const upgrades = Math.max(0, Math.ceil((maxEnhance - relic.enhance) / 3) - (4 - relic.substats.length))
  const averageRolls = relic.substats.map((substat) => ({
    ...substat,
    value: substat.value + SubStatValues[substat.stat][relic.grade as ValidGrade].mid * upgrades / relic.substats.length,
  }))
  return {
    now: toBuildRelic(relic, relic.enhance, relic.substats),
    maxed: toBuildRelic(relic, maxEnhance, relic.substats),
    finished: toBuildRelic(relic, maxEnhance, averageRolls),
  }
}

function toBuildRelic(relic: Relic, level: number, substats: Relic['substats']): BuildRelic {
  const { stat } = relic.main
  const leveled: Relic = {
    ...relic,
    substats,
    augmentedStats: {
      ...relic.augmentedStats,
      mainStat: stat,
      mainValue: calculateRelicMainStatValue(stat, relic.grade, level) / (isFlat(stat) ? 1 : 100),
    },
  }
  RelicFilters.condenseRelicSubstatsForOptimizerSingle([leveled])
  return { id: relic.id, part: relic.part, set: relic.set, condensedStats: leveled.condensedStats!, atRisk: false }
}
