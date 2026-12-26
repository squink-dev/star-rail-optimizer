import type {
  ColDef,
  GetRowIdParams,
  GridOptions,
  SelectionChangedEvent,
} from 'ag-grid-community'
import type {
  MainStats,
  Parts,
} from 'lib/constants/constants'
import type { SalvageResult } from 'lib/relics/salvage/salvageTypes'
import { AnySetCellRenderer } from 'lib/rendering/gridRenderers'
import { useRelicStore } from 'lib/stores/relic/relicStore'
import { RelicDetail } from 'lib/tabs/tabSalvager/RelicDetail'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { useReasons } from 'lib/tabs/tabSalvager/useReasons'
import { AgGridReact } from 'lib/ui/agGrid'
import {
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import type {
  Relic,
  RelicId,
} from 'types/relic'

export type SalvageRow = Relic & { result: SalvageResult }
export type SalvageColumn = ColDef<SalvageRow>

const gridOptions: GridOptions<SalvageRow> = {
  rowHeight: 33,
  suppressMultiSort: true,
  suppressScrollOnNewData: true,
  suppressNoRowsOverlay: true,
  getRowId: (params: GetRowIdParams<SalvageRow>) => params.data.id,
}

/** Results with their relics. Advice can be one step behind the inventory, so relics that are gone are left out. */
export function useSalvageRows(results: SalvageResult[]): SalvageRow[] {
  const relicsById = useRelicStore((s) => s.relicsById)
  return useMemo(() =>
    results.flatMap((result): SalvageRow[] => {
      const relic = relicsById[result.relicId]
      return relic ? [{ ...relic, result }] : []
    }), [results, relicsById])
}

/** A list of relics with the details of the selected one next to it. `columns` come before the common ones and should be memoized. */
export function RelicTable({ rows, columns, emptyText }: { rows: SalvageRow[], columns: SalvageColumn[], emptyText: string }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Columns' })
  const { t: tCommon } = useTranslation('common')
  const { describeReason } = useReasons()
  const [selectedId, setSelectedId] = useState<RelicId | null>(null)

  const columnDefs = useMemo((): SalvageColumn[] => [
    ...columns,
    { field: 'set', headerName: t(($) => $.Set), width: 50, cellRenderer: AnySetCellRenderer },
    { field: 'part', headerName: t(($) => $.Part), width: 75, valueFormatter: (p) => p.value ? tCommon(($) => $.ReadableParts[p.value as Parts]) : '' },
    {
      field: 'main.stat',
      headerName: t(($) => $.MainStat),
      width: 95,
      valueFormatter: (p) => p.value ? tCommon(($) => $.ShortReadableStats[p.value as MainStats]) : '',
    },
    { field: 'enhance', headerName: t(($) => $.Level), width: 65, valueFormatter: (p) => `+${p.value as number}` },
    {
      headerName: t(($) => $.Reason),
      flex: 1,
      sortable: false,
      cellStyle: { justifyContent: 'flex-start', textAlign: 'left' },
      valueGetter: (p) => p.data ? describeReason(p.data.result) : '',
    },
  ], [columns, t, tCommon, describeReason])

  return (
    <div className={classes.split}>
      {rows.length > 0
        ? (
          <div id='salvageGrid' className={`ag-theme-balham-dark ${classes.grid}`}>
            <AgGridReact
              rowData={rows}
              columnDefs={columnDefs}
              gridOptions={gridOptions}
              defaultColDef={{ sortable: true, suppressHeaderMenuButton: true, sortingOrder: ['asc', 'desc'], headerClass: 'relicsTableHeader' }}
              rowSelection={{ mode: 'singleRow', checkboxes: false, enableClickSelection: true }}
              onSelectionChanged={(e: SelectionChangedEvent<SalvageRow>) => {
                // Filtering out the selected row also fires this, and should not clear the detail
                const row = e.api.getSelectedRows()[0] as SalvageRow | undefined
                if (row) setSelectedId(row.id)
              }}
            />
          </div>
        )
        : <div className={`${classes.panel} ${classes.empty}`}>{emptyText}</div>}
      <RelicDetail result={rows.find((row) => row.id === selectedId)?.result} />
    </div>
  )
}
