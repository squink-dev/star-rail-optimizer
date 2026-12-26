import {
  ActionIcon,
  Button,
} from '@mantine/core'
import {
  IconPlus,
  IconTrash,
} from '@tabler/icons-react'
import type { SalvagerTeam } from 'lib/relics/salvage/salvageTypes'
import { Assets } from 'lib/rendering/assets'
import classes from 'lib/tabs/tabRoster/RosterTab.module.css'
import {
  SalvagerController,
  useSalvagerSession,
} from 'lib/tabs/tabSalvager/salvagerController'
import tileClasses from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { useSalvagerNames } from 'lib/tabs/tabSalvager/useSalvagerNames'
import { CharacterSelect } from 'lib/ui/selectors/CharacterSelect'
import { useTranslation } from 'react-i18next'

export function TeamsSection() {
  const { t } = useTranslation('rosterTab', { keyPrefix: 'Teams' })
  const { teams } = useSalvagerSession()

  return (
    <section className={classes.section}>
      <div className={classes.headingRow}>
        <div>
          <h2 className={classes.heading}>{t(($) => $.Title) /* Teams */}</h2>
          <div className={classes.hint}>{t(($) => $.Hint)}</div>
        </div>
        <Button variant='default' onClick={SalvagerController.addTeam}>{t(($) => $.Add) /* Add team */}</Button>
      </div>
      {teams.length > 0 && (
        <div className={classes.teams}>
          {teams.map((team, index) => <Team key={index} team={team} index={index} />)}
        </div>
      )}
    </section>
  )
}

function Team({ team, index }: { team: SalvagerTeam, index: number }) {
  const { t } = useTranslation('rosterTab', { keyPrefix: 'Teams' })
  const { characterName } = useSalvagerNames()

  return (
    <div className={classes.team}>
      <div className={classes.teamSlots}>
        {team.map((id, slot) => (
          <CharacterSelect
            key={slot}
            value={id}
            onChange={(next) => SalvagerController.setTeamMember(index, slot, next)}
            renderTrigger={(open) => (
              <button
                type='button'
                className={tileClasses.tile}
                aria-label={id ? t(($) => $.Change, { character: characterName(id) }) : t(($) => $.Pick)}
                onClick={open}
              >
                {id
                  ? <img src={Assets.getCharacterAvatarById(id)} alt='' />
                  : (
                    <span className={tileClasses.addIcon}>
                      <IconPlus size={20} />
                    </span>
                  )}
                <span className={tileClasses.tileName}>{id ? characterName(id) : t(($) => $.Empty) /* Empty */}</span>
              </button>
            )}
          />
        ))}
      </div>
      <ActionIcon variant='subtle' color='gray' aria-label={t(($) => $.Remove)} onClick={() => SalvagerController.removeTeam(index)}>
        <IconTrash size={16} />
      </ActionIcon>
    </div>
  )
}
