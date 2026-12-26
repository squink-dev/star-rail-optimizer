import {
  Button,
  Modal,
} from '@mantine/core'
import { getUsedCharacters } from 'lib/relics/salvage/salvageDemands'
import { Assets } from 'lib/rendering/assets'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import classes from 'lib/tabs/tabRoster/RosterTab.module.css'
import {
  CharacterStatus,
  SalvagerController,
  useSalvagerSession,
} from 'lib/tabs/tabSalvager/salvagerController'
import tileClasses from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { useSalvagerNames } from 'lib/tabs/tabSalvager/useSalvagerNames'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

/** One click per character to say who is played. */
export function PickCharactersButton({ primary = false }: { primary?: boolean }) {
  const { t } = useTranslation('rosterTab', { keyPrefix: 'Pick' })
  const { characterName } = useSalvagerNames()
  const session = useSalvagerSession()
  const characters = useCharacterStore((s) => s.characters)
  const [open, setOpen] = useState(false)
  function finish() {
    SalvagerController.confirmUsed()
    setOpen(false)
  }

  const used = new Set(getUsedCharacters(session, characters))

  return (
    <>
      <Button variant={primary ? 'filled' : 'default'} disabled={!characters.length} onClick={() => setOpen(true)}>
        {t(($) => $.Open) /* Choose who you play */}
      </Button>
      <Modal opened={open} onClose={() => setOpen(false)} title={t(($) => $.Title) /* Who do you play? */} size={760} centered>
        <div className={classes.section}>
          <div className={classes.hint}>{t(($) => $.Hint)}</div>
          <div className={tileClasses.tiles}>
            {characters.map(({ id }) => (
              <button
                key={id}
                type='button'
                className={tileClasses.tile}
                aria-pressed={used.has(id)}
                onClick={() => SalvagerController.setStatus(id, used.has(id) ? CharacterStatus.TIER : CharacterStatus.USED)}
              >
                <img src={Assets.getCharacterAvatarById(id)} alt='' />
                <span className={tileClasses.tileName}>{characterName(id)}</span>
              </button>
            ))}
          </div>
          <div className={classes.headingRow}>
            <span>{t(($) => $.Count, { count: used.size })}</span>
            <Button onClick={finish}>{t(($) => $.Done) /* Done */}</Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
