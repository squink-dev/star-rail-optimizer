import {
  Badge,
  Button,
  Table,
} from '@mantine/core'
import {
  DemandGroup,
  type RelicFit,
  type SalvageResult,
  SalvageVerdict,
} from 'lib/relics/salvage/salvageTypes'
import { Assets } from 'lib/rendering/assets'
import { ScoringType } from 'lib/scoring/scoringConfig'
import { useRelicById } from 'lib/stores/relic/relicStore'
import { RelicLocator } from 'lib/tabs/tabRelics/RelicLocator'
import { RelicPreview } from 'lib/tabs/tabRelics/RelicPreview'
import {
  SalvagerController,
  useSalvagerSession,
} from 'lib/tabs/tabSalvager/salvagerController'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import {
  toPercent,
  useReasons,
} from 'lib/tabs/tabSalvager/useReasons'
import { useSalvagerNames } from 'lib/tabs/tabSalvager/useSalvagerNames'
import { HeaderText } from 'lib/ui/HeaderText'
import { useTranslation } from 'react-i18next'

const TOP_FITS = 5
const VERDICT_COLORS: Record<SalvageVerdict, string> = {
  [SalvageVerdict.LEVEL]: 'blue',
  [SalvageVerdict.KEEP]: 'green',
  [SalvageVerdict.REVIEW]: 'yellow',
  [SalvageVerdict.SALVAGE]: 'red',
}

export function VerdictBadge({ verdict }: { verdict: SalvageVerdict }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Verdict' })
  return <Badge size='sm' radius='sm' variant='light' tt='none' color={VERDICT_COLORS[verdict]}>{t(($) => $[verdict])}</Badge>
}

export function RelicDetail({ result }: { result?: SalvageResult }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Detail' })
  const { t: tLevel } = useTranslation('salvagerTab', { keyPrefix: 'Level' })
  const { describeReason, describeStop } = useReasons()
  const relic = useRelicById(result?.relicId)
  const { keptRelicIds } = useSalvagerSession()

  if (!result || !relic) return <div className={`${classes.panel} ${classes.empty}`}>{t(($) => $.SelectRelic)}</div>

  const kept = keptRelicIds.includes(relic.id)
  const { advice } = result

  return (
    <div className={`${classes.panel} ${classes.detail}`}>
      <div className={classes.row}>
        <VerdictBadge verdict={result.verdict} />
        <span>{describeReason(result)}</span>
      </div>
      {advice && (
        <div>
          <div className={classes.instruction}>{tLevel(($) => $.To, { level: advice.levelTo })}</div>
          {advice.stopPoints.map((stop) => <div key={stop.level}>{describeStop(stop)}</div>)}
        </div>
      )}
      <div className={classes.detailCard}>
        <RelicPreview relic={relic} scoringType={ScoringType.NONE} unhoverable />
      </div>
      <div className={classes.row}>
        <RelicLocator relic={relic} compact />
        <Button size='compact-md' variant={kept ? 'filled' : 'default'} style={{ flex: 1 }} onClick={() => SalvagerController.toggleKept(relic.id)}>
          {kept ? t(($) => $.Unkeep) : t(($) => $.Keep)}
        </Button>
      </div>
      {relic.locked && result.verdict === SalvageVerdict.SALVAGE && <div className={classes.hint}>{t(($) => $.Locked)}</div>}
      {result.fits.length > 0 && <FitsTable fits={result.fits.slice(0, TOP_FITS)} />}
    </div>
  )
}

function FitsTable({ fits }: { fits: RelicFit[] }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Detail' })
  const { characterName } = useSalvagerNames()

  function note({ group, wantedSet, wantedMain }: RelicFit): string {
    const notes = [
      group === DemandGroup.UNOWNED && t(($) => $.NotOwned),
      group === DemandGroup.OWNED && t(($) => $.NotUsed),
      group === DemandGroup.PLANNED && t(($) => $.Planned),
      !wantedSet && t(($) => $.OtherSet),
      !wantedMain && t(($) => $.OtherMain),
    ]
    return notes.filter(Boolean).join(', ')
  }

  return (
    <div>
      <HeaderText>{t(($) => $.FitsTitle) /* Best characters */}</HeaderText>
      <Table fz='sm' horizontalSpacing={4} verticalSpacing={4}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>{t(($) => $.Character)}</Table.Th>
            <Table.Th ta='right'>{t(($) => $.BetterThan)}</Table.Th>
            <Table.Th ta='right'>{t(($) => $.Chance)}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {fits.map((fit) => (
            <Table.Tr key={fit.characterId}>
              <Table.Td>
                <div className={classes.row}>
                  <img src={Assets.getCharacterAvatarById(fit.characterId)} alt='' className={classes.avatar} />
                  <div>
                    <div>{characterName(fit.characterId)}</div>
                    <div className={classes.hint}>{note(fit)}</div>
                  </div>
                </div>
              </Table.Td>
              <Table.Td ta='right'>{t(($) => $.OfDrops, { share: toPercent(fit.betterThan) })}</Table.Td>
              <Table.Td ta='right'>{toPercent(fit.chance)}%</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
      <div className={classes.hint}>{t(($) => $.FitsHint)}</div>
    </div>
  )
}
