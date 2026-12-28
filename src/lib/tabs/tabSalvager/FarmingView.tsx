import {
  Button,
  Switch,
  Table,
} from '@mantine/core'
import {
  FARMING_DOMAINS,
  type FarmingDomain,
} from 'lib/relics/salvage/farmingDomains'
import type {
  CraftSuggestion,
  FarmingDomainResult,
  FarmingHelp,
  FarmingPlan,
  FarmingStep,
} from 'lib/relics/salvage/salvageTypes'
import { Assets } from 'lib/rendering/assets'
import {
  SalvagerController,
  useSalvagerSession,
} from 'lib/tabs/tabSalvager/salvagerController'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { useSalvagerNames } from 'lib/tabs/tabSalvager/useSalvagerNames'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

const DOMAINS_BY_ID = new Map(FARMING_DOMAINS.map((domain) => [domain.id, domain]))
const TOP_HELPS = 4
const TOP_PARTS = 3

/** Where to spend Trailblaze Power over the next week. */
export function FarmingView({ farming }: { farming: FarmingPlan }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Farming' })
  const { options, plannedCharacters } = useSalvagerSession()
  const [showAll, setShowAll] = useState(false)

  return (
    <div className={classes.sections}>
      <section className={classes.stack}>
        <div className={classes.titleRow}>
          <div>
            <h2 className={classes.heading}>{t(($) => $.Title) /* This week */}</h2>
            <div className={classes.hint}>{farming.steps.length ? t(($) => $.Hint) : t(($) => $.None)}</div>
          </div>
          {plannedCharacters.length > 0 && (
            <Switch
              label={t(($) => $.ForPlanned) /* Farm for characters you want to get */}
              checked={options.farmForPlanned}
              onChange={(event) => SalvagerController.setOptions({ farmForPlanned: event.currentTarget.checked })}
            />
          )}
        </div>
        {farming.steps.length > 0 && <div className={classes.list}>{farming.steps.map((step) => <Step key={step.domainId} step={step} />)}</div>}
      </section>
      {farming.crafts.length > 0 && (
        <section className={classes.stack}>
          <div>
            <h2 className={classes.heading}>{t(($) => $.Craft.Title) /* Craft instead of farming */}</h2>
            <div className={classes.hint}>{t(($) => $.Craft.Hint)}</div>
          </div>
          <div className={classes.list}>{farming.crafts.map((craft) => <Craft key={`${craft.characterId}${craft.part}`} craft={craft} />)}</div>
        </section>
      )}
      {farming.domains.length > 0 && (
        <section className={classes.stack}>
          <div>
            <Button variant='default' aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
              {showAll ? t(($) => $.HideAll) /* Hide all domains */ : t(($) => $.ShowAll) /* Show all domains */}
            </Button>
          </div>
          {showAll && <DomainTable domains={farming.domains} />}
        </section>
      )}
    </div>
  )
}

function Step({ step }: { step: FarmingStep }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Farming' })

  return (
    <div className={classes.step}>
      <div className={classes.instruction}>{t(($) => $.Days, { count: step.days })}</div>
      <DomainName
        domain={DOMAINS_BY_ID.get(step.domainId)!}
        note={step.alternatives.length > 0 ? t(($) => $.Alternatives, { names: step.alternatives.join(', ') }) : undefined}
      />
      <Helps helps={step.helps} />
    </div>
  )
}

function DomainName({ domain, note }: { domain: FarmingDomain, note?: string }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Farming' })
  const { setName } = useSalvagerNames()
  return (
    <div className={classes.row}>
      {domain.sets.map((set) => <img key={set} src={Assets.getSetImage(set, undefined, true)} alt='' className={classes.setIcon} />)}
      <div>
        <div>{domain.id}</div>
        <div className={classes.hint}>
          {domain.type === 'cavern' ? t(($) => $.Cavern) : t(($) => $.Planar)}: {domain.sets.map(setName).join(', ')}
        </div>
        {note && <div className={classes.hint}>{note}</div>}
      </div>
    </div>
  )
}

function Helps({ helps }: { helps: FarmingHelp[] }) {
  const { t } = useTranslation('common')
  const { characterName } = useSalvagerNames()
  return (
    <div className={classes.helps}>
      {helps.slice(0, TOP_HELPS).map(({ characterId, parts }) => (
        <div key={characterId} className={classes.row}>
          <img src={Assets.getCharacterAvatarById(characterId)} alt='' className={classes.avatar} />
          <div>
            <div>{characterName(characterId)}</div>
            <div className={classes.hint}>{parts.slice(0, TOP_PARTS).map((part) => t(($) => $.ReadableParts[part])).join(', ')}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

function Craft({ craft }: { craft: CraftSuggestion }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Farming' })
  const { t: tCommon } = useTranslation('common')
  const { characterName, setName } = useSalvagerNames()
  return (
    <div className={classes.row}>
      <img src={Assets.getCharacterAvatarById(craft.characterId)} alt='' className={classes.avatar} />
      <img src={Assets.getSetImage(craft.set, craft.part, true)} alt='' className={classes.setIcon} />
      <div>
        <div>
          {t(($) => $.Craft.Piece, {
            character: characterName(craft.characterId),
            part: tCommon(($) => $.ReadableParts[craft.part]),
            stat: tCommon(($) => $.ReadableStats[craft.main]),
          })}
        </div>
        <div className={classes.hint}>{setName(craft.set)}</div>
        <div className={classes.hint}>
          {t(($) => $.Craft.Why[craft.replaces ?? 'MISSING'])} {!craft.hasSetBonus && t(($) => $.Craft.NoBonus) /* The set bonus needs another piece first. */}
        </div>
      </div>
    </div>
  )
}

function DomainTable({ domains }: { domains: FarmingDomainResult[] }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Farming' })
  return (
    <div className={classes.panel}>
      <Table verticalSpacing={8}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>{t(($) => $.Domain)}</Table.Th>
            <Table.Th ta='right'>{t(($) => $.Compared)}</Table.Th>
            <Table.Th ta='right'>{t(($) => $.Upgrade)}</Table.Th>
            <Table.Th pl={32}>{t(($) => $.For)}</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {domains.map(({ domainId, relativeGain, runsPerUpgrade, helps }) => (
            <Table.Tr key={domainId}>
              <Table.Td>
                <DomainName domain={DOMAINS_BY_ID.get(domainId)!} />
              </Table.Td>
              <Table.Td ta='right'>{Math.round(relativeGain * 100)}%</Table.Td>
              <Table.Td ta='right'>{Number.isFinite(runsPerUpgrade) ? Math.max(1, Math.round(runsPerUpgrade)) : t(($) => $.Never)}</Table.Td>
              <Table.Td pl={32}>
                <Helps helps={helps} />
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </div>
  )
}
