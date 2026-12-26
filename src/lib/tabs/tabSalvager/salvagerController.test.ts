// @vitest-environment jsdom
import { DEFAULT_SALVAGER_SESSION } from 'lib/relics/salvage/salvageTypes'
import { useGlobalStore } from 'lib/stores/app/appStore'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import {
  CharacterStatus,
  SalvagerController,
} from 'lib/tabs/tabSalvager/salvagerController'
import type {
  Character,
  CharacterId,
} from 'types/character'
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

vi.mock('lib/state/saveState', () => ({ SaveState: { delayedSave: vi.fn() } }))

const [KAFKA, PELA, ACHERON, ELLEN] = ['1005', '1106', '1308', '1514'] as CharacterId[]
const session = () => useGlobalStore.getState().savedSession.relicSalvager

describe('setStatus', () => {
  beforeEach(() => {
    useGlobalStore.getState().setSavedSessionKey('relicSalvager', DEFAULT_SALVAGER_SESSION)
    const character = (id: CharacterId, equipped = {}) => ({ id, equipped, builds: [], form: {} } as unknown as Character)
    useCharacterStore.getState().setCharacters([character(KAFKA, { Head: 'a' }), character(ACHERON, { Head: 'b' }), character(PELA)])
  })

  it('starts from everyone wearing relics on the first change', () => {
    SalvagerController.setStatus(PELA, CharacterStatus.USED)
    expect(session().usedCharacters).toEqual([KAFKA, ACHERON, PELA])
    SalvagerController.setStatus(KAFKA, CharacterStatus.TIER)
    expect(session().usedCharacters).toEqual([ACHERON, PELA])
  })

  it('takes the starting guess over once confirmed', () => {
    SalvagerController.confirmUsed()
    expect(session().usedCharacters).toEqual([KAFKA, ACHERON])
  })

  it('leaves who is in use open if the change is about someone else', () => {
    SalvagerController.setStatus(ELLEN, CharacterStatus.PLANNED)
    expect(session()).toMatchObject({ usedCharacters: [], plannedCharacters: [ELLEN] })
  })

  it('keeps a character in one list at a time', () => {
    SalvagerController.setStatus(PELA, CharacterStatus.IGNORED)
    SalvagerController.setStatus(PELA, CharacterStatus.USED)
    expect(session().ignoredCharacters).toEqual([])
    SalvagerController.setStatus(PELA, CharacterStatus.IGNORED)
    expect(session()).toMatchObject({ usedCharacters: [KAFKA, ACHERON], ignoredCharacters: [PELA] })
  })
})

describe('teams', () => {
  beforeEach(() => {
    useGlobalStore.getState().setSavedSessionKey('relicSalvager', { ...DEFAULT_SALVAGER_SESSION, usedCharacters: [KAFKA] })
    useCharacterStore.getState().setCharacters([KAFKA, PELA].map((id) => ({ id, equipped: {}, builds: [], form: {} } as unknown as Character)))
    SalvagerController.addTeam()
    SalvagerController.addTeam()
  })

  it('moves a character to their new team', () => {
    SalvagerController.setTeamMember(0, 0, KAFKA)
    SalvagerController.setTeamMember(1, 2, KAFKA)
    expect(session().teams).toEqual([[null, null, null, null], [null, null, KAFKA, null]])
  })

  it('counts everyone on a team as played or planned', () => {
    SalvagerController.setTeamMember(0, 0, PELA)
    SalvagerController.setTeamMember(0, 1, ELLEN)
    expect(session()).toMatchObject({ usedCharacters: [KAFKA, PELA], plannedCharacters: [ELLEN] })
  })

  it('takes characters nobody plays off their team', () => {
    SalvagerController.setTeamMember(0, 0, KAFKA)
    SalvagerController.togglePriority(KAFKA)
    SalvagerController.setStatus(KAFKA, CharacterStatus.TIER)
    expect(session()).toMatchObject({ teams: [[null, null, null, null], [null, null, null, null]], priorityCharacters: [] })
  })
})
