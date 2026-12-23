import { Table } from '@mantine/core'
import { FARMING_DOMAINS } from 'lib/relics/salvage/farmingDomains'
import type { FarmingResult } from 'lib/relics/salvage/salvageTypes'
import { Assets } from 'lib/rendering/assets'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { useSalvagerNames } from 'lib/tabs/tabSalvager/useSalvagerNames'
import { useTranslation } from 'react-i18next'

const DOMAINS_BY_ID = new Map(FARMING_DOMAINS.map((domain) => [domain.id, domain]))
const TOP_BENEFICIARIES = 3
const TOP_PARTS = 2

export function FarmingView({ farming }: { farming: FarmingResult[] }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Farming' })
  const { t: tCommon } = useTranslation('common')
  const { characterName, setName } = useSalvagerNames()

  if (!farming.length) return <div className={`${classes.panel} ${classes.empty}`}>{t(($) => $.NoTeams)}</div>

  return (
    <div className={`${classes.panel} ${classes.stack}`}>
      <div>{t(($) => $.Intro)}</div>
      <Table verticalSpacing={8}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>#</Table.Th>
            <Table.Th>{t(($) => $.Domain)}</Table.Th>
            <Table.Th ta='right'>{t(($) => $.Gain)}</Table.Th>
            <Table.Th ta='right'>{t(($) => $.Upgrade)}</Table.Th>
            <Table.Th pl={32}>{t(($) => $.For)}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {farming.map((result, i) => {
            const domain = DOMAINS_BY_ID.get(result.domainId)!
            return (
              <Table.Tr key={result.domainId}>
                <Table.Td>{i + 1}</Table.Td>
                <Table.Td>
                  <div className={classes.row}>
                    {domain.sets.map((set) => <img key={set} src={Assets.getSetImage(set, undefined, true)} alt='' className={classes.setIcon} />)}
                    <div>
                      <div>{domain.sets.map(setName).join(' / ')}</div>
                      <div className={classes.hint}>
                        {domain.type === 'cavern' ? t(($) => $.Cavern) : t(($) => $.Planar)}: {domain.id}
                      </div>
                    </div>
                  </div>
                </Table.Td>
                <Table.Td ta='right'>{result.gainPerRun.toFixed(1)}</Table.Td>
                <Table.Td ta='right'>
                  {Number.isFinite(result.runsPerUpgrade) ? result.runsPerUpgrade.toFixed(1) : t(($) => $.Never)}
                </Table.Td>
                <Table.Td pl={32}>
                  <div className={classes.wrap} style={{ gap: 16 }}>
                    {result.beneficiaries.slice(0, TOP_BENEFICIARIES).map(({ characterId, share, parts }) => (
                      <div key={characterId} className={classes.row}>
                        <img src={Assets.getCharacterAvatarById(characterId)} alt='' className={classes.avatar} />
                        <div>
                          <div>{characterName(characterId)} {Math.round(share * 100)}%</div>
                          <div className={classes.hint}>{parts.slice(0, TOP_PARTS).map((part) => tCommon(($) => $.ReadableParts[part])).join(', ')}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Table.Td>
              </Table.Tr>
            )
          })}
        </Table.Tbody>
      </Table>
    </div>
  )
}
