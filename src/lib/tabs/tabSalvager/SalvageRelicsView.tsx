import {
  Badge,
  Button,
  SegmentedControl,
  Table,
} from '@mantine/core'
import type {
  ColDef,
  GetRowIdParams,
  GridOptions,
  SelectionChangedEvent,
} from 'ag-grid-community'
import type { TFunction } from 'i18next'
import type {
  MainStats,
  Parts,
} from 'lib/constants/constants'
import {
  DemandGroup,
  type RelicFit,
  SalvageReason,
  type SalvageResult,
  SalvageVerdict,
  type StopPoint,
} from 'lib/relics/salvage/salvageTypes'
import { Assets } from 'lib/rendering/assets'
import {
  AnySetCellRenderer,
  GradeCellRenderer,
} from 'lib/rendering/gridRenderers'
import { ScoringType } from 'lib/scoring/scoringConfig'
import {
  OFF_SET_FACTOR,
  TWO_PIECE_SET_FACTOR,
} from 'lib/sets/recommendations/setPreferences'
import {
  useRelicById,
  useRelicStore,
} from 'lib/stores/relic/relicStore'
import { RelicLocator } from 'lib/tabs/tabRelics/RelicLocator'
import { RelicPreview } from 'lib/tabs/tabRelics/RelicPreview'
import {
  SalvagerController,
  useSalvagerSession,
} from 'lib/tabs/tabSalvager/salvagerController'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { useSalvagerNames } from 'lib/tabs/tabSalvager/useSalvagerNames'
import { AgGridReact } from 'lib/ui/agGrid'
import { HeaderText } from 'lib/ui/HeaderText'
import {
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { CharacterId } from 'types/character'
import type {
  Relic,
  RelicId,
} from 'types/relic'

const VERDICTS = [SalvageVerdict.SALVAGE, SalvageVerdict.REVIEW, SalvageVerdict.LEVEL, SalvageVerdict.KEEP]
const VERDICT_COLORS: Record<SalvageVerdict, string> = {
  [SalvageVerdict.LEVEL]: 'blue',
  [SalvageVerdict.KEEP]: 'green',
  [SalvageVerdict.REVIEW]: 'yellow',
  [SalvageVerdict.SALVAGE]: 'red',
}
const ALL = 'ALL'
const TOP_FITS = 5

type SalvageRow = Relic & { result: SalvageResult }

const gridOptions: GridOptions<SalvageRow> = {
  rowHeight: 33,
  suppressMultiSort: true,
  suppressScrollOnNewData: true,
  suppressNoRowsOverlay: true,
  getRowId: (params: GetRowIdParams<SalvageRow>) => params.data.id,
}

const percent = (value: number) => Math.floor(value)
const chancePercent = (value: number) => Math.round(value * 100)

function getMainFit(result: SalvageResult): RelicFit | undefined {
  return result.fits.find((fit) => fit.characterId === result.characterId) ?? result.fits[0]
}

function getNeededFit(result: SalvageResult): number | null {
  const fit = getMainFit(result)
  return fit ? neededFit(fit, result.verdict) : null
}

// A relic worth leveling has to beat what the character wears, others only have to come close
function neededFit(fit: RelicFit, verdict: SalvageVerdict): number {
  return verdict === SalvageVerdict.LEVEL ? fit.target : fit.bar
}

function describeReason(result: SalvageResult, t: TFunction<'salvagerTab', 'Reason'>, characterName: (id: CharacterId) => string): string {
  const fit = getMainFit(result)
  const name = fit ? characterName(fit.characterId) : ''
  const character = fit?.group === DemandGroup.TOP_TIER ? t(($) => $.NotOwned, { character: name }) : name

  if (result.reason === SalvageReason.LAST_USABLE) {
    return t(($) => $.LAST_USABLE, { character: result.characterId ? characterName(result.characterId) : character })
  }
  if (result.verdict !== SalvageVerdict.LEVEL && result.reason !== SalvageReason.FIT) {
    return t(($) => $[result.reason as Exclude<SalvageReason, 'FIT' | 'LAST_USABLE'>])
  }
  if (!fit) return t(($) => $.NoCharacters)
  // A finished relic either meets the bar or doesn't, so only relics with rolls left have a chance in between
  const uncertain = fit.keepChance > 0 && fit.keepChance < 1
  switch (result.verdict) {
    case SalvageVerdict.LEVEL:
      return t(($) => $.Chance, { character, chance: chancePercent(fit.upgradeChance) })
    case SalvageVerdict.KEEP:
      return uncertain ? t(($) => $.Chance, { character, chance: chancePercent(fit.keepChance) }) : t(($) => $.GoodEnough, { character })
    case SalvageVerdict.REVIEW:
      return uncertain ? t(($) => $.LowChance, { character, chance: chancePercent(fit.keepChance) }) : t(($) => $.JustShort, { character })
    case SalvageVerdict.SALVAGE:
      return t(($) => $.TooWeak, { character })
  }
}

export function SalvageRelicsView({ results }: { results: SalvageResult[] }) {
  const { t } = useTranslation('salvagerTab')
  const { t: tReason } = useTranslation('salvagerTab', { keyPrefix: 'Reason' })
  const { t: tCommon } = useTranslation('common')
  const { characterName } = useSalvagerNames()
  const [verdict, setVerdict] = useState<SalvageVerdict | typeof ALL>(ALL)
  const [selectedId, setSelectedId] = useState<RelicId | null>(null)

  // Results can be one evaluation behind the inventory, so skip relics that are gone
  const relicsById = useRelicStore((s) => s.relicsById)
  const rows = useMemo(() =>
    results.flatMap((result): SalvageRow[] => {
      const relic = relicsById[result.relicId]
      return relic ? [{ ...relic, result }] : []
    }), [results, relicsById])
  const visible = useMemo(() => verdict === ALL ? rows : rows.filter((row) => row.result.verdict === verdict), [rows, verdict])
  const count = (value: SalvageVerdict) => rows.filter((row) => row.result.verdict === value).length

  const columnDefs = useMemo((): ColDef<SalvageRow>[] => [
    {
      headerName: t(($) => $.Columns.Verdict),
      width: 100,
      valueGetter: (p) => p.data ? VERDICTS.indexOf(p.data.result.verdict) : -1,
      cellRenderer: (p: { data?: SalvageRow }) => p.data && <VerdictBadge verdict={p.data.result.verdict} />,
      sort: 'asc',
    },
    { field: 'set', headerName: t(($) => $.Columns.Set), width: 45, cellRenderer: AnySetCellRenderer },
    {
      headerName: '★',
      width: 35,
      cellRenderer: GradeCellRenderer,
      valueGetter: (p) => p.data ? p.data.grade + (p.data.initialRolls ?? 3) * 10 + (p.data.verified ? 100 : 0) : 0,
    },
    { field: 'enhance', headerName: '+', width: 40 },
    { field: 'part', headerName: t(($) => $.Columns.Part), width: 70, valueFormatter: (p) => p.value ? tCommon(($) => $.ReadableParts[p.value as Parts]) : '' },
    {
      field: 'main.stat',
      headerName: t(($) => $.Columns.MainStat),
      width: 90,
      valueFormatter: (p) => p.value ? tCommon(($) => $.ShortReadableStats[p.value as MainStats]) : '',
    },
    {
      headerName: t(($) => $.Columns.LevelTo),
      width: 75,
      valueGetter: (p) => p.data?.result.levelTo ?? null,
      valueFormatter: (p) => p.value ? `+${p.value}` : '',
    },
    {
      headerName: t(($) => $.Columns.Fit),
      width: 60,
      valueGetter: (p) => p.data ? getMainFit(p.data.result)?.averageFit ?? 0 : 0,
      valueFormatter: (p) => `${percent(p.value as number)}%`,
    },
    {
      headerName: t(($) => $.Columns.Needs),
      width: 60,
      valueGetter: (p) => p.data ? getNeededFit(p.data.result) : null,
      valueFormatter: (p) => p.value == null ? '' : `${Math.ceil(p.value as number)}%`,
    },
    {
      headerName: t(($) => $.Columns.Reason),
      flex: 1,
      sortable: false,
      cellStyle: { justifyContent: 'flex-start', textAlign: 'left' },
      valueGetter: (p) => p.data ? describeReason(p.data.result, tReason, characterName) : '',
    },
  ], [t, tReason, tCommon, characterName])

  const selected = rows.find((row) => row.id === selectedId)?.result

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
      <div className={classes.hint}>{t(($) => $.FitHint) /* Fit is how close a relic comes to a perfect one... */}</div>
      <div className={classes.split}>
        {visible.length > 0
          ? (
            <div id='salvageGrid' className={`ag-theme-balham-dark ${classes.grid}`}>
              <AgGridReact
                rowData={visible}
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
          : <div className={`${classes.panel} ${classes.empty}`}>{t(($) => $.Empty.NoMatches)}</div>}
        <SalvageDetail result={selected} />
      </div>
    </div>
  )
}

function VerdictBadge({ verdict }: { verdict: SalvageVerdict }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Verdict' })
  return <Badge size='sm' radius='sm' variant='light' color={VERDICT_COLORS[verdict]}>{t(($) => $[verdict])}</Badge>
}

function SalvageDetail({ result }: { result?: SalvageResult }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Detail' })
  const { t: tReason } = useTranslation('salvagerTab', { keyPrefix: 'Reason' })
  const { characterName } = useSalvagerNames()
  const relic = useRelicById(result?.relicId)
  const { keptRelicIds } = useSalvagerSession()

  if (!result || !relic) return <div className={`${classes.panel} ${classes.empty}`}>{t(($) => $.SelectRelic)}</div>

  const kept = keptRelicIds.includes(relic.id)

  return (
    <div className={`${classes.panel} ${classes.detail}`}>
      <div className={classes.row}>
        <VerdictBadge verdict={result.verdict} />
        <span>{describeReason(result, tReason, characterName)}</span>
      </div>
      <div className={classes.detailCard}>
        <RelicPreview relic={relic} scoringType={ScoringType.NONE} unhoverable />
      </div>
      <div className={classes.row}>
        <RelicLocator relic={relic} compact />
        <Button size='compact-md' variant={kept ? 'filled' : 'default'} style={{ flex: 1 }} onClick={() => SalvagerController.toggleKept(relic.id)}>
          {kept ? t(($) => $.Unkeep) : t(($) => $.Keep)}
        </Button>
      </div>
      {result.verdict === SalvageVerdict.LEVEL && <StopPoints result={result} />}
      {result.fits.length > 0 && <FitsTable fits={result.fits.slice(0, TOP_FITS)} verdict={result.verdict} />}
    </div>
  )
}

function StopPoints({ result }: { result: SalvageResult }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Detail' })
  const { characterName, statNames } = useSalvagerNames()
  const fit = getMainFit(result)
  if (!fit || result.levelTo == null) return null
  const { setFactor } = fit

  function describe(stop: StopPoint): string {
    if (stop.type === 'reveal') {
      return stop.goodStats.length
        ? t(($) => $.StopReveal, { level: stop.level, stats: statNames(stop.goodStats) })
        : t(($) => $.StopRevealNone, { level: stop.level })
    }
    const check = t(($) => $.StopRolls, { level: stop.level, fit: Math.ceil(stop.minScore * setFactor) })
    if (stop.minGoodRolls === 0) return check
    return `${check} (${t(($) => $.StopHits, { hits: stop.minGoodRolls, rolls: stop.rollsDone, stats: statNames(stop.goodStats) })})`
  }

  return (
    <div className={classes.stack}>
      <HeaderText>{t(($) => $.StopTitle, { level: result.levelTo }) /* Level to +{{level}} */}</HeaderText>
      <div>
        {t(($) => $.StopTarget, {
          target: Math.ceil(fit.target),
          character: characterName(fit.characterId),
          chance: chancePercent(fit.upgradeChance),
        })}
      </div>
      {result.stopPoints.length
        ? (
          <ul className={classes.stops}>
            {result.stopPoints.map((stop) => <li key={stop.level}>{describe(stop)}</li>)}
          </ul>
        )
        : <div>{t(($) => $.NoStops)}</div>}
    </div>
  )
}

function FitsTable({ fits, verdict }: { fits: RelicFit[], verdict: SalvageVerdict }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Detail' })
  const { characterName } = useSalvagerNames()

  const ownedNote = (fit: RelicFit) => fit.group === DemandGroup.TOP_TIER ? ` (${t(($) => $.NotOwned)})` : ''
  const setNote = (fit: RelicFit) => {
    if (fit.setFactor === OFF_SET_FACTOR) return ` (${t(($) => $.OffSet)})`
    if (fit.setFactor === TWO_PIECE_SET_FACTOR) return ` (${t(($) => $.TwoPiece)})`
    return ''
  }

  return (
    <div>
      <HeaderText>{t(($) => $.FitsTitle) /* Best characters */}</HeaderText>
      <Table fz='sm' horizontalSpacing={4} verticalSpacing={4}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>{t(($) => $.Character)}</Table.Th>
            <Table.Th ta='right'>{t(($) => $.Now)}</Table.Th>
            <Table.Th ta='right'>{t(($) => $.Average)}</Table.Th>
            <Table.Th ta='right'>{t(($) => $.Bar)}</Table.Th>
            <Table.Th ta='right'>{t(($) => $.Chance)}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {fits.map((fit) => (
            <Table.Tr key={fit.characterId}>
              <Table.Td>
                <div className={classes.row}>
                  <img src={Assets.getCharacterAvatarById(fit.characterId)} alt='' className={classes.avatar} />
                  <span>{characterName(fit.characterId)}{ownedNote(fit)}{setNote(fit)}</span>
                </div>
              </Table.Td>
              <Table.Td ta='right'>{percent(fit.currentFit)}%</Table.Td>
              <Table.Td ta='right'>{percent(fit.averageFit)}%</Table.Td>
              <Table.Td ta='right'>{Math.ceil(neededFit(fit, verdict))}%</Table.Td>
              <Table.Td ta='right'>{chancePercent(verdict === SalvageVerdict.LEVEL ? fit.upgradeChance : fit.keepChance)}%</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </div>
  )
}
