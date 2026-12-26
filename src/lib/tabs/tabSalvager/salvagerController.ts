import { SavedSessionKeys } from 'lib/constants/constantsSession'
import { getUsedCharacters } from 'lib/relics/salvage/salvageDemands'
import { TEAM_SIZE } from 'lib/relics/salvage/salvagerSession'
import {
  type RelicSalvagerSession,
  type SalvageOptions,
  type SalvagerTeam,
} from 'lib/relics/salvage/salvageTypes'
import type { SetPreference } from 'lib/sets/recommendations/setPreferences'
import { SaveState } from 'lib/state/saveState'
import { useGlobalStore } from 'lib/stores/app/appStore'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import type { CharacterId } from 'types/character'
import type { RelicId } from 'types/relic'

export enum CharacterStatus {
  USED = 'USED',
  PLANNED = 'PLANNED',
  TIER = 'TIER',
  IGNORED = 'IGNORED',
}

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

  toggleSalvaged(id: RelicId) {
    const { salvagedRelicIds } = getSession()
    update({ salvagedRelicIds: salvagedRelicIds.includes(id) ? salvagedRelicIds.filter((x) => x !== id) : [...salvagedRelicIds, id] })
  },

  clearSalvaged() {
    update({ salvagedRelicIds: [] })
  },

  setSalvageGoal(salvageGoal: number | null) {
    update({ salvageGoal })
  },

  addTeam(id: CharacterId) {
    const team = emptyTeam()
    team[0] = id
    update({ teams: [...getSession().teams, team] })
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

  /** Moves a character to one of the lists, or to none so that their tier decides. */
  setStatus(id: CharacterId, status: CharacterStatus) {
    const session = getSession()
    const used = session.usedCharacters.length ? session.usedCharacters : getUsedCharacters(session, useCharacterStore.getState().characters)
    // Until the player changes who is in use, everyone wearing relics counts
    const changesUsed = status === CharacterStatus.USED || used.includes(id)
    const place = (ids: CharacterId[], list: CharacterStatus) => [...ids.filter((x) => x !== id), ...(status === list ? [id] : [])]
    update({
      usedCharacters: changesUsed ? place(used, CharacterStatus.USED) : session.usedCharacters,
      plannedCharacters: place(session.plannedCharacters, CharacterStatus.PLANNED),
      ignoredCharacters: place(session.ignoredCharacters, CharacterStatus.IGNORED),
    })
  },

  planCharacters(ids: CharacterId[]) {
    update({ plannedCharacters: [...new Set([...getSession().plannedCharacters, ...ids])] })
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
