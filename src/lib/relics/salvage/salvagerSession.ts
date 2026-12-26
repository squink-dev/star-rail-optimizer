import {
  DEFAULT_KEEP_RULES,
  DEFAULT_SALVAGE_OPTIONS,
  DEFAULT_SALVAGER_SESSION,
  type RelicSalvagerSession,
  type Strictness,
} from 'lib/relics/salvage/salvageTypes'
import type { CharacterId } from 'types/character'

export const TEAM_SIZE = 4

/**
 * Fills in settings added since the save was made and drops characters that no longer exist.
 * Older saves only have teams: their members count as used if the player owns them, and as planned if not.
 */
export function normalizeSalvagerSession(
  saved: Partial<RelicSalvagerSession> | undefined,
  characterExists: (id: CharacterId) => boolean,
  isOwned: (id: CharacterId) => boolean,
): RelicSalvagerSession {
  if (!saved) return DEFAULT_SALVAGER_SESSION
  const session = { ...DEFAULT_SALVAGER_SESSION, ...saved }
  const inTeams = saved.usedCharacters ? [] : [...new Set(session.teams.flat())].filter((id): id is CharacterId => id != null && characterExists(id))

  // Older saves could have a character on several teams. The first one counts
  const placed = new Set<CharacterId>()
  const teams = session.teams.map((team) =>
    Array.from({ length: TEAM_SIZE }, (_, i) => {
      const id = team[i]
      if (!id || !characterExists(id) || placed.has(id)) return null
      placed.add(id)
      return id
    })
  )

  const { strictness, considerTopTier, farmForPlanned, protectLocked, rules } = { ...DEFAULT_SALVAGE_OPTIONS, ...session.options }
  return {
    ...session,
    teams,
    usedCharacters: [...session.usedCharacters.filter(characterExists), ...inTeams.filter(isOwned)],
    plannedCharacters: [...new Set([...session.plannedCharacters.filter(characterExists), ...inTeams.filter((id) => !isOwned(id))])],
    ignoredCharacters: session.ignoredCharacters.filter(characterExists),
    priorityCharacters: session.priorityCharacters.filter(characterExists),
    setPreferences: Object.fromEntries(
      Object.entries(session.setPreferences).filter(([id]) => characterExists(id as CharacterId)),
    ),
    // Picked one by one to drop settings that no longer exist
    options: {
      // Older saves have a number from -20 to 20
      strictness: Math.sign(strictness ?? 0) as Strictness,
      considerTopTier,
      farmForPlanned,
      protectLocked,
      rules: { ...DEFAULT_KEEP_RULES, ...rules, tiers: { ...DEFAULT_KEEP_RULES.tiers, ...rules?.tiers } },
    },
  }
}
