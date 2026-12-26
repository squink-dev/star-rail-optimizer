import { AppPages } from 'lib/tabs/navigation/constants'
import { navigateTo } from 'lib/tabs/navigation/utils'
import { switchToCharacter } from 'lib/tabs/tabOptimizer/optimizerForm/optimizerFormActions'
import { startTransition } from 'react'
import type { CharacterId } from 'types/character'

/** Opens the optimizer with everything the player set up for the character. */
export function openInOptimizer(id: CharacterId) {
  navigateTo(AppPages.OPTIMIZER)
  startTransition(() => switchToCharacter(id))
}
