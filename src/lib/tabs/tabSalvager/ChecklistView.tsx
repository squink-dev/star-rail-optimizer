import {
  Button,
  Checkbox,
  NumberInput,
} from '@mantine/core'
import { IconLock } from '@tabler/icons-react'
import { getSalvageChecklist } from 'lib/relics/salvage/salvageChecklist'
import {
  type SalvageResult,
  SalvageVerdict,
} from 'lib/relics/salvage/salvageTypes'
import { LocatorFilterImage } from 'lib/tabs/tabRelics/RelicLocator'
import {
  RelicTable,
  type SalvageColumn,
  type SalvageRow,
  useSalvageRows,
} from 'lib/tabs/tabSalvager/RelicTable'
import {
  SalvagerController,
  useSalvagerSession,
} from 'lib/tabs/tabSalvager/salvagerController'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { useRelicPosition } from 'lib/tabs/tabSalvager/useRelicPosition'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

/** Relics to salvage in game, in an order where none of them moves while working through the list. */
export function ChecklistView({ results }: { results: SalvageResult[] }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Checklist' })
  const { t: tLocator } = useTranslation('relicsTab', { keyPrefix: 'Toolbar.RelicLocator' })
  const { salvagedRelicIds, salvageGoal } = useSalvagerSession()
  const locate = useRelicPosition()
  const rows = useSalvageRows(results)
  const listed = useMemo(() => getSalvageChecklist(rows, salvageGoal), [rows, salvageGoal])
  const salvaged = useMemo(() => new Set(salvagedRelicIds), [salvagedRelicIds])

  const suggested = rows.filter(({ result }) => result.verdict === SalvageVerdict.SALVAGE).length
  const done = listed.filter((row) => salvaged.has(row.id)).length
  const locked = listed.filter((row) => row.locked && !salvaged.has(row.id)).length

  const columns = useMemo((): SalvageColumn[] => [
    {
      headerName: t(($) => $.Done),
      width: 55,
      sortable: false,
      cellRenderer: (p: { data?: SalvageRow }) =>
        p.data && (
          <Checkbox
            size='xs'
            aria-label={t(($) => $.Done)}
            checked={salvaged.has(p.data.id)}
            onChange={() => SalvagerController.toggleSalvaged(p.data!.id)}
            onClick={(event) => event.stopPropagation()}
          />
        ),
    },
    {
      headerName: t(($) => $.Position),
      width: 155,
      sortable: false,
      cellRenderer: (p: { data?: SalvageRow }) => {
        if (!p.data) return null
        const { row, column, part, set } = locate(p.data)
        return (
          <div className={classes.row}>
            <LocatorFilterImage filters={{ part, set }} compact />
            {tLocator(($) => $.Location, { rowIndex: row, columnIndex: column })}
            {p.data.locked && <IconLock size={14} aria-label={t(($) => $.Locked)} />}
          </div>
        )
      },
    },
  ], [t, tLocator, locate, salvaged])

  return (
    <div className={classes.stack}>
      <div className={`${classes.panel} ${classes.checklist}`}>
        <NumberInput
          label={t(($) => $.Goal) /* How many to salvage */}
          placeholder={t(($) => $.GoalAll, { count: suggested }) /* All {{count}} */}
          value={salvageGoal ?? ''}
          min={1}
          allowDecimal={false}
          allowNegative={false}
          w={180}
          onChange={(value) => SalvagerController.setSalvageGoal(typeof value === 'number' && value > 0 ? value : null)}
        />
        <div className={classes.checklistText}>
          <div>{t(($) => $.Progress, { done, count: listed.length }) /* {{done}} of {{count}} done */}</div>
          <div className={classes.hint}>
            {salvageGoal != null && salvageGoal > suggested ? t(($) => $.GoalTooHigh, { count: suggested }) : t(($) => $.Hint)}
            {locked > 0 && ` ${t(($) => $.LockedHint, { count: locked })}`}
          </div>
        </div>
        <Button variant='default' disabled={!salvaged.size} onClick={SalvagerController.clearSalvaged}>{t(($) => $.Clear) /* Clear ticks */}</Button>
      </div>
      <RelicTable rows={listed} columns={columns} emptyText={t(($) => $.Empty)} />
    </div>
  )
}
