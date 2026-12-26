import { Tabs } from '@mantine/core'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import { useRelicStore } from 'lib/stores/relic/relicStore'
import { FarmingView } from 'lib/tabs/tabSalvager/FarmingView'
import { useSalvagerSession } from 'lib/tabs/tabSalvager/salvagerController'
import { SalvageRelicsView } from 'lib/tabs/tabSalvager/SalvageRelicsView'
import { SalvagerOptions } from 'lib/tabs/tabSalvager/SalvagerOptions'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { TeamsView } from 'lib/tabs/tabSalvager/TeamsView'
import { useSalvageResults } from 'lib/tabs/tabSalvager/useSalvageResults'
import { useTranslation } from 'react-i18next'

export function SalvagerTab() {
  const { t } = useTranslation('salvagerTab')
  const { output, failed, buildCheck, uncheckedCharacters } = useSalvageResults()
  const hasRelics = useRelicStore((s) => s.relics.length > 0)
  const hasCharacters = useCharacterStore((s) => s.characters.length > 0)
  const session = useSalvagerSession()
  const hasDemand = hasCharacters || session.plannedCharacters.length > 0 || session.teams.some((team) => team.some(Boolean))

  function emptyMessage(): string | null {
    if (!hasRelics) return t(($) => $.Empty.NoRelics)
    if (!hasDemand) return t(($) => $.Empty.NoCharacters)
    if (failed) return t(($) => $.Empty.Error)
    return null
  }
  const message = emptyMessage()

  return (
    <div className={classes.tab}>
      <Tabs defaultValue='relics' variant='outline' keepMounted={false}>
        <Tabs.List mb={12}>
          <Tabs.Tab value='relics'>{t(($) => $.Views.Relics) /* Relics */}</Tabs.Tab>
          <Tabs.Tab value='farming'>{t(($) => $.Views.Farming) /* Farming priority */}</Tabs.Tab>
          <Tabs.Tab value='teams'>{t(($) => $.Views.Teams) /* Teams and sets */}</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value='relics'>
          <div className={classes.stack}>
            <SalvagerOptions buildCheck={buildCheck} uncheckedCharacters={uncheckedCharacters} />
            {message ? <div className={`${classes.panel} ${classes.empty}`}>{message}</div> : output && <SalvageRelicsView results={output.results} />}
          </div>
        </Tabs.Panel>
        <Tabs.Panel value='farming'>
          {message ? <div className={`${classes.panel} ${classes.empty}`}>{message}</div> : output && <FarmingView farming={output.farming} />}
        </Tabs.Panel>
        <Tabs.Panel value='teams'>
          <TeamsView />
        </Tabs.Panel>
      </Tabs>
    </div>
  )
}
