import {
  Tooltip,
  UnstyledButton,
} from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import classes from 'lib/layout/RosterStrip.module.css'
import { useSceneCharacter } from 'lib/layout/useSceneCharacter'
import { useCharacterModalStore } from 'lib/overlays/modals/characterModalStore'
import { Assets } from 'lib/rendering/assets'
import { useGlobalStore } from 'lib/stores/app/appStore'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import { AppPages } from 'lib/tabs/navigation/constants'
import { CharacterTabController } from 'lib/tabs/tabCharacters/characterTabController'
import { switchToCharacter } from 'lib/tabs/tabOptimizer/optimizerForm/optimizerFormActions'
import {
  startTransition,
  useEffect,
  useRef,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { CharacterId } from 'types/character'

function selectCharacter(id: CharacterId) {
  startTransition(() => switchToCharacter(id))
}

function addCharacter() {
  useCharacterModalStore.getState().openOverlay({ initialForm: null, onOk: CharacterTabController.onCharacterModalOk })
}

/** The row of round portraits across the top of the game's character screen, used here to switch the character being optimized. The Characters page has its own list. */
export function RosterStrip() {
  const { t } = useTranslation('sidebar', { keyPrefix: 'Roster' })
  const { t: tCharacters } = useTranslation('gameData', { keyPrefix: 'Characters' })
  const page = useGlobalStore((s) => s.activeKey)
  const characters = useCharacterStore((s) => s.characters)
  const selected = useSceneCharacter()
  const selectedRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [selected, page])

  if (page !== AppPages.OPTIMIZER) return null

  return (
    <div className={classes.strip} role='group' aria-label={t(($) => $.Label)}>
      <div className={classes.scroller}>
        {characters.map(({ id }) => {
          const name = tCharacters(($) => $[id].LongName)
          return (
            <Tooltip key={id} label={name} openDelay={250}>
              <UnstyledButton
                ref={id === selected ? selectedRef : undefined}
                className={classes.avatar}
                aria-label={name}
                aria-pressed={id === selected}
                onClick={() => selectCharacter(id)}
              >
                <img src={Assets.getCharacterAvatarById(id)} alt='' width={40} height={40} loading='lazy' />
              </UnstyledButton>
            </Tooltip>
          )
        })}
      </div>
      <Tooltip label={t(($) => $.Add)} openDelay={250}>
        <UnstyledButton className={classes.add} aria-label={t(($) => $.Add) /* Add a character */} onClick={addCharacter}>
          <IconPlus size={18} />
        </UnstyledButton>
      </Tooltip>
    </div>
  )
}
