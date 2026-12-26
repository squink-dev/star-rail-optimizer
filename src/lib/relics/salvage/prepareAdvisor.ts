import type { AdvisorInput } from 'lib/relics/salvage/advisor'
import {
  prepareBuilds,
  toStages,
} from 'lib/relics/salvage/buildScenarios'
import { MIN_GRADE } from 'lib/relics/salvage/evaluateSalvage'
import {
  buildSalvageDemands,
  savedBuildRelicIds,
} from 'lib/relics/salvage/salvageDemands'
import type { RelicSalvagerSession } from 'lib/relics/salvage/salvageTypes'
import { RelicScorer } from 'lib/relics/scoring/relicScorer'
import { getScoringMetadata } from 'lib/stores/scoring/scoringStore'
import type {
  Character,
  CharacterId,
} from 'types/character'
import type { Relic } from 'types/relic'

/** Collects everything the advisor needs from the stores, so it can run in a worker. */
export function prepareAdvisor(
  session: RelicSalvagerSession,
  characters: Character[],
  relics: Relic[],
): { input: AdvisorInput, unsupported: CharacterId[] } {
  const scorer = new RelicScorer()
  const relicsById = Object.fromEntries(relics.map((relic) => [relic.id, relic]))
  const { scenarios, profiles, unsupported } = prepareBuilds(session, characters, relicsById)
  return {
    unsupported,
    input: {
      relics,
      stages: new Map(relics.filter((relic) => relic.grade >= MIN_GRADE).map((relic) => [relic.id, toStages(relic)])),
      demands: buildSalvageDemands(session, characters, relicsById, (id) => scorer.getMeta(id), getScoringMetadata),
      scenarios,
      profiles,
      keptRelicIds: session.keptRelicIds,
      savedBuildRelicIds: savedBuildRelicIds(characters),
      options: session.options,
    },
  }
}
