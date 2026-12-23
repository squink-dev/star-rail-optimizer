import { SavedSessionKeys } from 'lib/constants/constantsSession'
import { TEAM_SIZE } from 'lib/relics/salvage/salvagerSession'
import {
  type RelicSalvagerSession,
  type SalvageOptions,
  type SalvagerTeam,
} from 'lib/relics/salvage/salvageTypes'
import type { SetPreference } from 'lib/sets/recommendations/setPreferences'
import { SaveState } from 'lib/state/saveState'
import { useGlobalStore } from 'lib/stores/app/appStore'
import type { CharacterId } from 'types/character'
import type { RelicId } from 'types/relic'

function getSession(): RelicSalvagerSession {
  return useGlobalStore.getState().savedSession.relicSalvager
}

function update(changes: Partial<RelicSalvagerSession>) {
  useGlobalStore.getState().setSavedSessionKey(SavedSessionKeys.relicSalvager, { ...getSession(), ...changes })
  SaveState.delayedSave()
}

export function useSalvagerSession(): RelicSalvagerSession {
  return useGlobalStore((s) => s.savedSession.relicSalvager)
}

export const SalvagerController = {
  setOptions(options: Partial<SalvageOptions>) {
    update({ options: { ...getSession().options, ...options } })
  },

  toggleKept(id: RelicId) {
    const { keptRelicIds } = getSession()
    update({ keptRelicIds: keptRelicIds.includes(id) ? keptRelicIds.filter((x) => x !== id) : [...keptRelicIds, id] })
  },

  addTeam() {
    update({ teams: [...getSession().teams, emptyTeam()] })
  },

  removeTeam(index: number) {
    update({ teams: getSession().teams.filter((_, i) => i !== index) })
  },

  setTeamMember(teamIndex: number, slot: number, id: CharacterId | null) {
    update({
      teams: getSession().teams.map((team, i) =>
        // A character fills one slot per team
        i === teamIndex ? team.map((member, j) => j === slot ? id : (member === id ? null : member)) : team
      ),
    })
  },

  /** Adds Team Showcase teams that aren't here yet. */
  copySavedTeams() {
    const { teams } = getSession()
    const known = new Set(teams.map(teamKey))
    const added = useGlobalStore.getState().savedSession.teamShowcaseSavedTeams
      .map((team) => emptyTeam().map((_, i) => team.characterIds[i] ?? null))
      .filter((team) => team.some(Boolean) && !known.has(teamKey(team)))
    if (added.length) update({ teams: [...teams.filter((team) => team.some(Boolean)), ...added] })
  },

  addCharacter(list: 'plannedCharacters' | 'ignoredCharacters', id: CharacterId) {
    const current = getSession()[list]
    if (!current.includes(id)) update({ [list]: [...current, id] })
  },

  removeCharacter(list: 'plannedCharacters' | 'ignoredCharacters', id: CharacterId) {
    update({ [list]: getSession()[list].filter((x) => x !== id) })
  },

  setSetPreference(id: CharacterId, sets: SetPreference) {
    update({ setPreferences: { ...getSession().setPreferences, [id]: sets } })
  },

  resetSetPreference(id: CharacterId) {
    const { [id]: _, ...setPreferences } = getSession().setPreferences
    update({ setPreferences })
  },

  resetAllSetPreferences() {
    update({ setPreferences: {} })
  },
}

function emptyTeam(): SalvagerTeam {
  return Array.from({ length: TEAM_SIZE }, () => null)
}

function teamKey(team: SalvagerTeam): string {
  return team.filter(Boolean).sort().join(',')
}
