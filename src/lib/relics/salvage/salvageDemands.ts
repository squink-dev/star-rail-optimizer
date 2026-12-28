import {
  type MainStats,
  Parts,
  PartsMainStats,
  Stats,
} from 'lib/constants/constants'
import {
  getTier,
  guideOf,
  type JudgedTier,
  Tier,
} from 'lib/relics/salvage/characterTiers'
import {
  DemandGroup,
  type RelicSalvagerSession,
  type SalvageDemand,
} from 'lib/relics/salvage/salvageTypes'
import type { ScorerMetadata } from 'lib/relics/scoring/types'
import { resolveSetPreference } from 'lib/sets/recommendations/setPreferences'
import { getGameMetadata } from 'lib/state/gameMetadata'
import type {
  Character,
  CharacterId,
} from 'types/character'
import type { ScoringMetadata } from 'types/metadata'
import type {
  Relic,
  RelicId,
} from 'types/relic'

type DemandSession = Pick<
  RelicSalvagerSession,
  'usedCharacters' | 'plannedCharacters' | 'ignoredCharacters' | 'priorityCharacters' | 'setPreferences' | 'options'
>
type Grouped = { group: DemandGroup, tier?: JudgedTier }

// Characters newer than the tier list are judged like the best ones, so nothing good for them is lost
const UNKNOWN_TIER = Tier.T0
// Gear for someone who isn't here yet can wait a little
const PLANNED_WEIGHT = 0.5
const PRIORITY_FACTOR = 2

/** The characters in use. Until the player picks some, those are the ones wearing relics. */
export function getUsedCharacters(session: Pick<DemandSession, 'usedCharacters'>, characters: Character[]): CharacterId[] {
  const picked = characters.filter(({ id }) => session.usedCharacters.includes(id))
  const used = picked.length ? picked : characters.filter((character) => Object.values(character.equipped ?? {}).some(Boolean))
  return used.map(({ id }) => id)
}

/** Sorts characters into groups. Relics are not judged for ignored characters, or for the lowest tier unless the player uses or wants them. */
export function groupCharacters(session: DemandSession, characters: Character[]): Map<CharacterId, Grouped> {
  const groups = new Map<CharacterId, Grouped>()
  getUsedCharacters(session, characters).forEach((id) => groups.set(id, { group: DemandGroup.USED }))
  session.plannedCharacters.forEach((id) => {
    if (!groups.has(id)) groups.set(id, { group: DemandGroup.PLANNED })
  })
  characters.forEach(({ id }) => {
    const tier = getTier(id) ?? UNKNOWN_TIER
    if (!groups.has(id) && tier !== Tier.T5 && !session.ignoredCharacters.includes(id)) groups.set(id, { group: DemandGroup.OWNED, tier })
  })
  if (session.options.considerTopTier) {
    getUnownedCharacters(session, characters).forEach((tier, id) => groups.set(id, { group: DemandGroup.UNOWNED, tier }))
  }
  return groups
}

/** Characters worth judging that the player has no version of. */
export function getUnownedCharacters(
  session: Pick<DemandSession, 'plannedCharacters' | 'ignoredCharacters'>,
  characters: Character[],
): Map<CharacterId, JudgedTier> {
  const known = new Set([...characters.map(({ id }) => id), ...session.plannedCharacters, ...session.ignoredCharacters].map(guideOf))
  // One entry per guide. The last id is the buffed version, if there is one
  const idByGuide = new Map((Object.keys(getGameMetadata().characters) as CharacterId[]).sort().map((id) => [guideOf(id), id]))

  const unowned = new Map<CharacterId, JudgedTier>()
  for (const [guide, id] of idByGuide) {
    const tier = getTier(id)
    if (tier && tier !== Tier.T5 && !known.has(guide)) unowned.set(id, tier)
  }
  return unowned
}

export function buildSalvageDemands(
  session: DemandSession,
  characters: Character[],
  relicsById: Partial<Record<RelicId, Relic>>,
  getScorerMetadata: (id: CharacterId) => ScorerMetadata,
  getMetadata: (id: CharacterId) => ScoringMetadata,
): SalvageDemand[] {
  const charactersById = new Map(characters.map((character) => [character.id, character]))

  return [...groupCharacters(session, characters)].map(([characterId, { group, tier }]) => {
    const equipped: Partial<Record<Parts, Relic>> = {}
    for (const [part, id] of Object.entries(charactersById.get(characterId)?.equipped ?? {}) as [Parts, RelicId | undefined][]) {
      const relic = id ? relicsById[id] : undefined
      if (relic) equipped[part] = relic
    }
    return {
      characterId,
      group,
      tier,
      weight: getWeight(session, characterId, group),
      meta: withPreferredMains(getScorerMetadata(characterId)),
      sets: resolveSetPreference(characterId, getMetadata(characterId), session.setPreferences).sets,
      equipped,
    }
  })
}

// What supports wear when nothing in the slot matters to what they do
const SURVIVAL_MAINS: MainStats[] = [Stats.HP_P, Stats.DEF_P]

/** The metadata lists every main stat of a slot if none matters. That is not the same as wanting all of them, like DMG spheres on a healer. */
function withPreferredMains(meta: ScorerMetadata): ScorerMetadata {
  const open = ([Parts.Body, Parts.Feet, Parts.PlanarSphere, Parts.LinkRope] as const).filter((part) => meta.parts[part].length >= PartsMainStats[part].length)
  if (!open.length) return meta
  const parts = { ...meta.parts }
  for (const part of open) {
    const mains = PartsMainStats[part] as MainStats[]
    const useful = mains.filter((stat) => (meta.stats[stat] ?? 0) > 0)
    parts[part] = useful.length ? useful : mains.filter((stat) => SURVIVAL_MAINS.includes(stat))
  }
  return { ...meta, parts }
}

function getWeight({ priorityCharacters, options }: DemandSession, id: CharacterId, group: DemandGroup): number {
  if (group === DemandGroup.PLANNED && !options.farmForPlanned) return 0
  const base = group === DemandGroup.USED ? 1 : (group === DemandGroup.PLANNED ? PLANNED_WEIGHT : 0)
  return priorityCharacters.includes(id) ? base * PRIORITY_FACTOR : base
}

export function savedBuildRelicIds(characters: Character[]): RelicId[] {
  return characters.flatMap((character) => (character.builds ?? []).flatMap((build) => Object.values(build.equipped).filter((id): id is RelicId => !!id)))
}
