import type { Parts } from 'lib/constants/constants'
import {
  DemandGroup,
  type RelicSalvagerSession,
  type SalvageDemand,
} from 'lib/relics/salvage/salvageTypes'
import { TOP_TIER_CHARACTERS } from 'lib/relics/salvage/topTierCharacters'
import type { ScorerMetadata } from 'lib/relics/scoring/types'
import {
  getPrydwenBuild,
  resolveSetPreference,
} from 'lib/sets/recommendations/setPreferences'
import type {
  Character,
  CharacterId,
} from 'types/character'
import type { ScoringMetadata } from 'types/metadata'
import type {
  Relic,
  RelicId,
} from 'types/relic'

type DemandSession = Pick<RelicSalvagerSession, 'teams' | 'plannedCharacters' | 'ignoredCharacters' | 'setPreferences' | 'options'>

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
  if (session.options.considerTopTier) {
    getUnownedTopTier(session, characters).forEach((id) => groups.set(id, DemandGroup.TOP_TIER))
  }
  return groups
}

/** Buffed versions and both Trailblazers share a guide, so having one of them counts as having the character. */
export function getUnownedTopTier(session: Pick<DemandSession, 'teams' | 'plannedCharacters' | 'ignoredCharacters'>, characters: Character[]): CharacterId[] {
  const guideOf = (id: CharacterId) => getPrydwenBuild(id)?.slug ?? id
  const known = new Set(
    [...characters.map(({ id }) => id), ...session.teams.flat().filter((id) => id != null), ...session.plannedCharacters, ...session.ignoredCharacters].map(
      guideOf,
    ),
  )
  return TOP_TIER_CHARACTERS.filter((id) => !known.has(guideOf(id)))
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
