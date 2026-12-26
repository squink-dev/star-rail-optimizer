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

  addTeam() {
    update({ teams: [...getSession().teams, emptyTeam()] })
  },

  removeTeam(index: number) {
    update({ teams: getSession().teams.filter((_, i) => i !== index) })
  },

  /** A character is on one team at most, so this takes them off their old one. Everyone on a team counts as played or planned. */
  setTeamMember(teamIndex: number, slot: number, id: CharacterId | null) {
    if (id) {
      const isOwned = useCharacterStore.getState().characters.some((character) => character.id === id)
      SalvagerController.setStatus(id, isOwned ? CharacterStatus.USED : CharacterStatus.PLANNED)
    }
    update({
      teams: getSession().teams.map((team, i) =>
        team.map((member, j) => {
          if (i === teamIndex && j === slot) return id
          return id && member === id ? null : member
        })
      ),
    })
  },

  togglePriority(id: CharacterId) {
    const { priorityCharacters } = getSession()
    update({ priorityCharacters: priorityCharacters.includes(id) ? priorityCharacters.filter((x) => x !== id) : [...priorityCharacters, id] })
  },

  /** Moves a character to one of the lists, or to none so that their tier decides. */
  setStatus(id: CharacterId, status: CharacterStatus) {
    const session = getSession()
    const used = session.usedCharacters.length ? session.usedCharacters : getUsedCharacters(session, useCharacterStore.getState().characters)
    // Until the player changes who is in use, everyone wearing relics counts
    const changesUsed = status === CharacterStatus.USED || used.includes(id)
    const isActive = status === CharacterStatus.USED || status === CharacterStatus.PLANNED
    const place = (ids: CharacterId[], list: CharacterStatus) => [...ids.filter((x) => x !== id), ...(status === list ? [id] : [])]
    update({
      usedCharacters: changesUsed ? place(used, CharacterStatus.USED) : session.usedCharacters,
      plannedCharacters: place(session.plannedCharacters, CharacterStatus.PLANNED),
      ignoredCharacters: place(session.ignoredCharacters, CharacterStatus.IGNORED),
      // Teams and priority are only for characters that are played or planned
      ...(!isActive && {
        teams: session.teams.map((team) => team.map((member) => member === id ? null : member)),
        priorityCharacters: session.priorityCharacters.filter((x) => x !== id),
      }),
    })
  },

  /** Turns the starting guess, everyone wearing relics, into the player's own choice. */
  confirmUsed() {
    const session = getSession()
    if (!session.usedCharacters.length) update({ usedCharacters: getUsedCharacters(session, useCharacterStore.getState().characters) })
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
