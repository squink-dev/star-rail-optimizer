import { Button } from '@mantine/core'
import {
  type LevelAdvice,
  LevelKind,
  type SalvageResult,
  SalvageVerdict,
} from 'lib/relics/salvage/salvageTypes'
import { Assets } from 'lib/rendering/assets'
import {
  useRelicById,
  useRelicStore,
} from 'lib/stores/relic/relicStore'
import { LocatorFilterImage } from 'lib/tabs/tabRelics/RelicLocator'
import { RelicLine } from 'lib/tabs/tabRoster/RelicLine'
import { SalvagerController } from 'lib/tabs/tabSalvager/salvagerController'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { useReasons } from 'lib/tabs/tabSalvager/useReasons'
import { useRelicPosition } from 'lib/tabs/tabSalvager/useRelicPosition'
import {
  type ReactNode,
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { RelicId } from 'types/relic'

const SHORT_LIST = 6

/** What to do with relics now, besides salvaging. */
export function TodoView({ levelPlan, results }: { levelPlan: LevelAdvice[], results: SalvageResult[] }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Todo' })
  const { describeReason } = useReasons()
  const relicsById = useRelicStore((s) => s.relicsById)

  const { tests, calls } = useMemo(() => {
    const present = results.filter((result) => relicsById[result.relicId])
    return {
      tests: present.flatMap(({ advice }) => advice?.kind === LevelKind.TEST ? [advice] : []).sort((a, b) => b.chance - a.chance),
      calls: present.filter(({ verdict }) => verdict === SalvageVerdict.REVIEW),
    }
  }, [results, relicsById])
  const plan = levelPlan.filter(({ relicId }) => relicsById[relicId])

  return (
    <div className={classes.sections}>
      <Section title={t(($) => $.Level.Title)} hint={plan.length ? t(($) => $.Level.Hint) : t(($) => $.Level.None)}>
        {plan.map((advice) => <LevelRow key={advice.relicId} advice={advice} />)}
      </Section>
      {tests.length > 0 && (
        <Section title={t(($) => $.Test.Title)} hint={t(($) => $.Test.Hint)}>
          {tests.map((advice) => <LevelRow key={advice.relicId} advice={advice} />)}
        </Section>
      )}
      {calls.length > 0 && (
        <Section title={t(($) => $.Call.Title)} hint={t(($) => $.Call.Hint)}>
          {calls.map((result) => (
            <div key={result.relicId} className={classes.todo}>
              <RelicLine id={result.relicId} />
              <div>{describeReason(result)}</div>
              <Position id={result.relicId} />
              <Button size='compact-md' variant='default' onClick={() => SalvagerController.toggleKept(result.relicId)}>
                {t(($) => $.Call.Keep) /* Keep */}
              </Button>
            </div>
          ))}
        </Section>
      )}
    </div>
  )
}

function Section({ title, hint, children }: { title: string, hint: string, children: ReactNode[] }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Todo' })
  const [showAll, setShowAll] = useState(false)
  const hidden = children.length - SHORT_LIST

  return (
    <section className={classes.stack}>
      <div>
        <h2 className={classes.heading}>{title}</h2>
        <div className={classes.hint}>{hint}</div>
      </div>
      {children.length > 0 && <div className={classes.list}>{showAll || hidden <= 2 ? children : children.slice(0, SHORT_LIST)}</div>}
      {!showAll && hidden > 2 && (
        <div>
          <Button variant='default' onClick={() => setShowAll(true)}>{t(($) => $.ShowMore, { count: hidden })}</Button>
        </div>
      )}
    </section>
  )
}

function LevelRow({ advice }: { advice: LevelAdvice }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Level' })
  const { describeLevelReason, describeStop } = useReasons()
  const [next, ...later] = advice.stopPoints
  const isStage = advice.kind !== LevelKind.TEST && advice.levelTo < advice.goal && next?.level !== advice.levelTo

  return (
    <div className={classes.todo}>
      <RelicLine id={advice.relicId} />
      <div>
        <div className={classes.instruction}>{t(($) => $.To, { level: advice.levelTo }) /* Level to +{{level}} */}</div>
        {isStage && <div className={classes.hint}>{t(($) => $.Again, { goal: advice.goal })}</div>}
        {next && <div>{describeStop(next)}</div>}
        {later.map((stop) => <div key={stop.level} className={classes.hint}>{describeStop(stop)}</div>)}
      </div>
      <Position id={advice.relicId} />
      <div className={classes.row}>
        <img src={Assets.getCharacterAvatarById(advice.characterId)} alt='' className={classes.avatar} />
        <span className={classes.hint}>{describeLevelReason(advice)}</span>
      </div>
    </div>
  )
}

function Position({ id }: { id: RelicId }) {
  const { t } = useTranslation('relicsTab', { keyPrefix: 'Toolbar.RelicLocator' })
  const locate = useRelicPosition()
  const relic = useRelicById(id)
  if (!relic) return null
  const { row, column, part, set } = locate(relic)
  return (
    <div className={classes.row}>
      <LocatorFilterImage filters={{ part, set }} compact />
      {t(($) => $.Location, { rowIndex: row, columnIndex: column })}
    </div>
  )
}
