import {
  Button,
  Tabs,
} from '@mantine/core'
import type { AdvisorOutput } from 'lib/relics/salvage/advisor'
import {
  LevelKind,
  SalvageVerdict,
} from 'lib/relics/salvage/salvageTypes'
import {
  AdvisorStatus,
  useAdvisorStore,
} from 'lib/stores/advisor/advisorStore'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import { useRelicStore } from 'lib/stores/relic/relicStore'
import { AppPages } from 'lib/tabs/navigation/constants'
import { navigateTo } from 'lib/tabs/navigation/utils'
import { PickCharactersButton } from 'lib/tabs/tabRoster/PickCharacters'
import { AllRelicsView } from 'lib/tabs/tabSalvager/AllRelicsView'
import { ChecklistView } from 'lib/tabs/tabSalvager/ChecklistView'
import { FarmingView } from 'lib/tabs/tabSalvager/FarmingView'
import { useSalvagerSession } from 'lib/tabs/tabSalvager/salvagerController'
import { SalvagerOptions } from 'lib/tabs/tabSalvager/SalvagerOptions'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { TodoView } from 'lib/tabs/tabSalvager/TodoView'
import { useTranslation } from 'react-i18next'

export function SalvagerTab() {
  const { t } = useTranslation('salvagerTab')
  const status = useAdvisorStore((s) => s.status)
  const output = useAdvisorStore((s) => s.output)
  const hasRelics = useRelicStore((s) => s.relics.length > 0)
  const hasCharacters = useCharacterStore((s) => s.characters.length > 0)
  const { usedCharacters } = useSalvagerSession()

  function message(): string | null {
    if (!hasRelics) return t(($) => $.Empty.NoRelics)
    // Outdated advice must not lead to salvaging the wrong relic
    if (status === AdvisorStatus.FAILED) return t(($) => $.Empty.Error)
    if (output) return null
    return status === AdvisorStatus.IDLE ? t(($) => $.Empty.NoCharacters) : t(($) => $.Empty.Loading)
  }
  const text = message()

  return (
    <div className={classes.tab}>
      {hasCharacters && !usedCharacters.length && (
        <div className={`${classes.panel} ${classes.titleRow}`}>
          <div>
            <h2 className={classes.heading}>{t(($) => $.FirstRun.Title) /* Who do you play? */}</h2>
            <div className={classes.hint}>{t(($) => $.FirstRun.Hint)}</div>
          </div>
          <PickCharactersButton primary />
        </div>
      )}
      <SalvagerOptions />
      {text && <div className={`${classes.panel} ${classes.empty}`}>{text}</div>}
      {!text && output && <Views output={output} />}
    </div>
  )
}

function Views({ output }: { output: AdvisorOutput }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Views' })
  const { results, levelPlan, farming } = output
  const todo = levelPlan.length + results.filter(({ verdict, advice }) => verdict === SalvageVerdict.REVIEW || advice?.kind === LevelKind.TEST).length
  const salvage = results.filter(({ verdict }) => verdict === SalvageVerdict.SALVAGE).length

  return (
    <Tabs defaultValue='todo' variant='outline' keepMounted={false}>
      <Tabs.List mb={20}>
        <Tabs.Tab value='todo'>{t(($) => $.Todo)} {todo}</Tabs.Tab>
        <Tabs.Tab value='salvage'>{t(($) => $.Salvage)} {salvage}</Tabs.Tab>
        <Tabs.Tab value='farming'>{t(($) => $.Farming)}</Tabs.Tab>
        <Tabs.Tab value='all'>{t(($) => $.All)} {results.length}</Tabs.Tab>
        <Button ml='auto' variant='default' onClick={() => navigateTo(AppPages.TEAMS)}>{t(($) => $.Teams) /* Change characters */}</Button>
      </Tabs.List>
      <Tabs.Panel value='todo'>
        <TodoView levelPlan={levelPlan} results={results} />
      </Tabs.Panel>
      <Tabs.Panel value='salvage'>
        <ChecklistView results={results} />
      </Tabs.Panel>
      <Tabs.Panel value='farming'>
        <FarmingView farming={farming} />
      </Tabs.Panel>
      <Tabs.Panel value='all'>
        <AllRelicsView results={results} />
      </Tabs.Panel>
    </Tabs>
  )
}
