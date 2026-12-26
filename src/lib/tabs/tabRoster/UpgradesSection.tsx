import { Button } from '@mantine/core'
import { IconChevronDown } from '@tabler/icons-react'
import { Stats } from 'lib/constants/constants'
import { Message } from 'lib/interactions/message'
import {
  LOADOUT_STATS,
  type LoadoutStats,
  type LoadoutSuggestion,
} from 'lib/relics/salvage/salvageTypes'
import { Assets } from 'lib/rendering/assets'
import * as equipmentService from 'lib/services/equipmentService'
import { SaveState } from 'lib/state/saveState'
import {
  AdvisorStatus,
  useAdvisorStore,
} from 'lib/stores/advisor/advisorStore'
import { useRelicById } from 'lib/stores/relic/relicStore'
import { openInOptimizer } from 'lib/tabs/tabRoster/openInOptimizer'
import { RelicLine } from 'lib/tabs/tabRoster/RelicLine'
import classes from 'lib/tabs/tabRoster/RosterTab.module.css'
import { useSalvagerNames } from 'lib/tabs/tabSalvager/useSalvagerNames'
import {
  Fragment,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { RelicId } from 'types/relic'

const FLAT_STATS: ReadonlySet<keyof LoadoutStats> = new Set(['HP', 'ATK', 'DEF', 'SPD'])

/** Relics in the inventory that would make a character in use better right away. */
export function UpgradesSection() {
  const { t } = useTranslation('rosterTab', { keyPrefix: 'Upgrades' })
  const status = useAdvisorStore((s) => s.status)
  const loadouts = useAdvisorStore((s) => s.output?.loadouts)

  function message(): string | null {
    if (status === AdvisorStatus.IDLE) return t(($) => $.NoData)
    if (status === AdvisorStatus.FAILED) return t(($) => $.Failed)
    if (!loadouts) return t(($) => $.Searching)
    return loadouts.length ? null : t(($) => $.None)
  }
  const text = message()

  return (
    <section className={classes.section}>
      <div>
        <h2 className={classes.heading}>{t(($) => $.Title) /* Better relics available */}</h2>
        <div className={classes.hint}>{text ?? t(($) => $.Hint)}</div>
      </div>
      {!text && loadouts?.map((suggestion) => <Upgrade key={suggestion.characterId} suggestion={suggestion} />)}
    </section>
  )
}

function Upgrade({ suggestion }: { suggestion: LoadoutSuggestion }) {
  const { t } = useTranslation('rosterTab', { keyPrefix: 'Upgrades' })
  const { characterName } = useSalvagerNames()
  const [open, setOpen] = useState(false)
  const { characterId, changes, gain, before, after } = suggestion
  const name = characterName(characterId)
  const filled = changes.filter((change) => !change.from).length

  function summary(): string {
    if (gain != null) return t(($) => $.Gain, { percent: Math.round(gain * 100) })
    const swapped = changes.length - filled
    const fills = t(($) => $.Fills, { count: filled })
    return swapped ? `${fills} ${t(($) => $.Swaps, { count: swapped })}` : fills
  }

  function equip() {
    equipmentService.equipRelicIds(changes.map(({ to }) => to), characterId)
    SaveState.delayedSave()
    Message.success(t(($) => $.Equipped, { character: name }))
  }

  return (
    <div className={classes.upgrade}>
      <button type='button' className={classes.upgradeHeader} aria-expanded={open} onClick={() => setOpen(!open)}>
        <img src={Assets.getCharacterAvatarById(characterId)} alt='' className={classes.avatar} />
        <div className={classes.upgradeTitle}>
          <div>{name}</div>
          <div className={classes.hint}>{summary()}</div>
        </div>
        <IconChevronDown size={18} className={classes.chevron} />
      </button>
      {open && (
        <div className={classes.upgradeBody}>
          <div className={classes.changes}>
            <div className={classes.columnLabel}>{t(($) => $.Now) /* Wearing now */}</div>
            <div className={classes.columnLabel}>{t(($) => $.Better) /* Better */}</div>
            {changes.map(({ part, from, to }) => (
              <Fragment key={part}>
                {from ? <RelicLine id={from} showSubstats /> : <div className={classes.columnLabel}>{t(($) => $.Nothing) /* Nothing */}</div>}
                <NewRelic id={to} />
              </Fragment>
            ))}
          </div>
          {before && after && <StatChanges before={before} after={after} />}
          <div className={classes.actions}>
            <Button onClick={equip}>{t(($) => $.Equip) /* Equip in this app */}</Button>
            <Button variant='default' onClick={() => openInOptimizer(characterId)}>{t(($) => $.OpenOptimizer) /* Open in optimizer */}</Button>
          </div>
          <div className={classes.hint}>{t(($) => $.EquipHint)}</div>
        </div>
      )}
    </div>
  )
}

function NewRelic({ id }: { id: RelicId }) {
  const { t } = useTranslation('rosterTab', { keyPrefix: 'Upgrades' })
  const { characterName, setName } = useSalvagerNames()
  const relic = useRelicById(id)
  if (!relic) return null
  const wearer = relic.equippedBy
  return <RelicLine id={id} showSubstats note={wearer ? t(($) => $.WornBy, { set: setName(relic.set), character: characterName(wearer) }) : undefined} />
}

function StatChanges({ before, after }: { before: LoadoutStats, after: LoadoutStats }) {
  const { t } = useTranslation('common')
  const format = (stat: keyof LoadoutStats, value: number) => FLAT_STATS.has(stat) ? Math.floor(value).toLocaleString() : `${(value * 100).toFixed(1)}%`
  const changed = LOADOUT_STATS.filter((stat) => format(stat, before[stat]) !== format(stat, after[stat]))

  return (
    <div className={classes.stats}>
      {changed.map((stat) => (
        <div key={stat}>
          <span className={classes.statLabel}>{t(($) => $.ShortReadableStats[Stats[stat]])}</span> {format(stat, before[stat])}{' '}
          <span className={classes.statLabel}>{t(($) => $.ChangesTo) /* to */}</span> {format(stat, after[stat])}
        </div>
      ))}
    </div>
  )
}
