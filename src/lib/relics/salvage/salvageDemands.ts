import type { Parts } from 'lib/constants/constants'
import {
  DemandGroup,
  type RelicSalvagerSession,
  type SalvageDemand,
} from 'lib/relics/salvage/salvageTypes'
import type { ScorerMetadata } from 'lib/relics/scoring/types'
import { resolveSetPreference } from 'lib/sets/recommendations/setPreferences'
import type {
  Character,
  CharacterId,
} from 'types/character'
import type { ScoringMetadata } from 'types/metadata'
import type {
  Relic,
  RelicId,
} from 'types/relic'

type DemandSession = Pick<RelicSalvagerSession, 'teams' | 'plannedCharacters' | 'ignoredCharacters' | 'setPreferences'>

/** Sorts characters into groups. Without any team, characters wearing relics count as used. */
export function groupCharacters(session: DemandSession, characters: Character[]): Map<CharacterId, DemandGroup> {
  const inTeams = session.teams.flat().filter((id): id is CharacterId => id != null)
  const used = inTeams.length
    ? inTeams
    : characters.filter((character) => Object.values(character.equipped ?? {}).some(Boolean)).map((character) => character.id)

  const groups = new Map<CharacterId, DemandGroup>()
  used.forEach((id) => groups.set(id, DemandGroup.USED))
  session.plannedCharacters.forEach((id) => {
    if (!groups.has(id)) groups.set(id, DemandGroup.PLANNED)
  })
  characters.forEach(({ id }) => {
    if (!groups.has(id) && !session.ignoredCharacters.includes(id)) groups.set(id, DemandGroup.OWNED)
  })
  return groups
}

export function buildSalvageDemands(
  session: DemandSession,
  characters: Character[],
  relicsById: Partial<Record<RelicId, Relic>>,
  getScorerMetadata: (id: CharacterId) => ScorerMetadata,
  getMetadata: (id: CharacterId) => ScoringMetadata,
): SalvageDemand[] {
  const charactersById = new Map(characters.map((character) => [character.id, character]))

  return [...groupCharacters(session, characters)].map(([characterId, group]) => {
    const equipped: Partial<Record<Parts, Relic>> = {}
    for (const [part, id] of Object.entries(charactersById.get(characterId)?.equipped ?? {}) as [Parts, RelicId | undefined][]) {
      const relic = id ? relicsById[id] : undefined
      if (relic) equipped[part] = relic
    }
    return {
      characterId,
      group,
      meta: getScorerMetadata(characterId),
      sets: resolveSetPreference(characterId, getMetadata(characterId), session.setPreferences).sets,
      equipped,
    }
  })
}

export function savedBuildRelicIds(characters: Character[]): RelicId[] {
  return characters.flatMap((character) => (character.builds ?? []).flatMap((build) => Object.values(build.equipped).filter((id): id is RelicId => !!id)))
}
