import { useGlobalStore } from 'lib/stores/app/appStore'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import { useOptimizerDisplayStore } from 'lib/stores/optimizerUI/useOptimizerDisplayStore'
import { AppPages } from 'lib/tabs/navigation/constants'
import { useCharacterTabStore } from 'lib/tabs/tabCharacters/useCharacterTabStore'
import type { CharacterId } from 'types/character'

/** The character the open page is about: the Characters page keeps its own focus, every other page follows the optimizer. */
export function useSceneCharacter(): CharacterId | undefined {
  const activeKey = useGlobalStore((s) => s.activeKey)
  const optimizerFocus = useOptimizerDisplayStore((s) => s.focusCharacterId)
  const charactersFocus = useCharacterTabStore((s) => s.focusCharacter)
  const firstCharacter = useCharacterStore((s) => s.characters[0]?.id)

  const focus = activeKey === AppPages.CHARACTERS ? charactersFocus : optimizerFocus
  return focus ?? firstCharacter
}
