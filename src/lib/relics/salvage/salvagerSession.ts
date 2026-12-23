import {
  DEFAULT_SALVAGE_OPTIONS,
  DEFAULT_SALVAGER_SESSION,
  type RelicSalvagerSession,
} from 'lib/relics/salvage/salvageTypes'
import type { CharacterId } from 'types/character'

export const TEAM_SIZE = 4

/** Fills in settings added since the save was made and drops characters that no longer exist. */
export function normalizeSalvagerSession(
  saved: Partial<RelicSalvagerSession> | undefined,
  characterExists: (id: CharacterId) => boolean,
): RelicSalvagerSession {
  if (!saved) return DEFAULT_SALVAGER_SESSION
  const session = { ...DEFAULT_SALVAGER_SESSION, ...saved }

  return {
    ...session,
    teams: session.teams.map((team) =>
      Array.from({ length: TEAM_SIZE }, (_, i) => {
        const id = team[i]
        return id && characterExists(id) ? id : null
      })
    ),
    plannedCharacters: session.plannedCharacters.filter(characterExists),
    ignoredCharacters: session.ignoredCharacters.filter(characterExists),
    setPreferences: Object.fromEntries(
      Object.entries(session.setPreferences).filter(([id]) => characterExists(id as CharacterId)),
    ),
    options: { ...DEFAULT_SALVAGE_OPTIONS, ...session.options },
  }
}
