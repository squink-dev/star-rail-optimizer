import { SegmentedControl } from '@mantine/core'
import {
  type SalvageResult,
  SalvageVerdict,
} from 'lib/relics/salvage/salvageTypes'
import { VerdictBadge } from 'lib/tabs/tabSalvager/RelicDetail'
import {
  RelicTable,
  type SalvageColumn,
  type SalvageRow,
  useSalvageRows,
} from 'lib/tabs/tabSalvager/RelicTable'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import {
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'

const ALL = 'ALL'
const VERDICTS = [SalvageVerdict.LEVEL, SalvageVerdict.KEEP, SalvageVerdict.REVIEW, SalvageVerdict.SALVAGE]

/** Every relic nobody wears, with the reason behind its verdict. */
export function AllRelicsView({ results }: { results: SalvageResult[] }) {
  const { t } = useTranslation('salvagerTab')
  const [verdict, setVerdict] = useState<SalvageVerdict | typeof ALL>(ALL)
  const rows = useSalvageRows(results)
  const visible = useMemo(() => verdict === ALL ? rows : rows.filter((row) => row.result.verdict === verdict), [rows, verdict])
  const count = (value: SalvageVerdict) => rows.filter((row) => row.result.verdict === value).length

  const columns = useMemo((): SalvageColumn[] => [
    {
      headerName: t(($) => $.Columns.Verdict),
      width: 100,
      valueGetter: (p) => p.data ? VERDICTS.indexOf(p.data.result.verdict) : -1,
      cellRenderer: (p: { data?: SalvageRow }) => p.data && <VerdictBadge verdict={p.data.result.verdict} />,
      sort: 'asc',
    },
  ], [t])

  return (
    <div className={classes.stack}>
      <SegmentedControl
        value={verdict}
        onChange={(value) => setVerdict(value as SalvageVerdict | typeof ALL)}
        data={[
          { value: ALL, label: `${t(($) => $.Verdict.All)} ${rows.length}` },
          ...VERDICTS.map((value) => ({ value, label: `${t(($) => $.Verdict[value])} ${count(value)}` })),
        ]}
      />
      <RelicTable rows={visible} columns={columns} emptyText={t(($) => $.Empty.NoMatches)} />
    </div>
  )
}
