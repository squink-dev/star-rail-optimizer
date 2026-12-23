import type {
  Sets,
  SubStats,
} from 'lib/constants/constants'
import { setToId } from 'lib/sets/setConfigRegistry'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import type { CharacterId } from 'types/character'

export function useSalvagerNames() {
  const { t: tGameData } = useTranslation('gameData')
  const { t: tCommon } = useTranslation('common')

  const characterName = useCallback((id: CharacterId) => tGameData(($) => $.Characters[id].LongName), [tGameData])
  const setName = useCallback((set: Sets) => tGameData(($) => $.RelicSets[setToId[set]].Name), [tGameData])
  const statNames = useCallback((stats: SubStats[]) => stats.map((stat) => tCommon(($) => $.Stats[stat])).join(', '), [tCommon])

  return { characterName, setName, statNames }
}
