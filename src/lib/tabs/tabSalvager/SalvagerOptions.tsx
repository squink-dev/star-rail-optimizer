import {
  Button,
  Modal,
  NumberInput,
  SegmentedControl,
  Switch,
} from '@mantine/core'
import { TIERS_UPDATED } from 'lib/relics/salvage/characterTiers'
import {
  copyLimit,
  keepShare,
} from 'lib/relics/salvage/evaluateSalvage'
import { getUnownedCharacters } from 'lib/relics/salvage/salvageDemands'
import {
  DEFAULT_SALVAGE_OPTIONS,
  DemandGroup,
  type KeepRules,
  type SalvageOptions,
  type Strictness,
  TierGroup,
} from 'lib/relics/salvage/salvageTypes'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import { useRelicStore } from 'lib/stores/relic/relicStore'
import {
  SalvagerController,
  useSalvagerSession,
} from 'lib/tabs/tabSalvager/salvagerController'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { toPercent } from 'lib/tabs/tabSalvager/useReasons'
import { HeaderText } from 'lib/ui/HeaderText'
import {
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'

const DAY_MS = 24 * 60 * 60 * 1000
const STALE_DAYS = 7

export function SalvagerOptions() {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Options' })
  const { options, importedAt } = useSalvagerSession()
  const [open, setOpen] = useState(false)

  function amountHint(): string {
    if (options.strictness < 0) return t(($) => $.KeepMoreHint)
    return options.strictness > 0 ? t(($) => $.SalvageMoreHint) : t(($) => $.BalancedHint)
  }

  return (
    <div className={classes.options}>
      <SegmentedControl
        aria-label={t(($) => $.Amount) /* How much to keep */}
        value={String(options.strictness)}
        data={[
          { value: '-1', label: t(($) => $.KeepMore) /* Keep more */ },
          { value: '0', label: t(($) => $.Balanced) /* Balanced */ },
          { value: '1', label: t(($) => $.SalvageMore) /* Salvage more */ },
        ]}
        onChange={(value) => SalvagerController.setOptions({ strictness: Number(value) as Strictness })}
      />
      <div className={classes.optionsText}>
        <div className={classes.hint}>{amountHint()}</div>
        {importedAt != null && <ImportAge importedAt={importedAt} />}
      </div>
      <Button variant='default' onClick={() => setOpen(true)}>{t(($) => $.Advanced) /* Advanced */}</Button>
      <Modal opened={open} onClose={() => setOpen(false)} title={t(($) => $.Advanced)} size={620} centered>
        <AdvancedOptions />
      </Modal>
    </div>
  )
}

function ImportAge({ importedAt }: { importedAt: number }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Import' })
  const days = Math.floor((Date.now() - importedAt) / DAY_MS)
  const age = days < 1 ? t(($) => $.Today) : t(($) => $.DaysAgo, { count: days })
  return <div className={classes.hint}>{days < STALE_DAYS ? age : `${age} ${t(($) => $.Stale)}`}</div>
}

function AdvancedOptions() {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Options' })
  const session = useSalvagerSession()
  const { options } = session
  const { rules } = options
  const relics = useRelicStore((s) => s.relics)
  const characters = useCharacterStore((s) => s.characters)
  const unownedCount = useMemo(() => getUnownedCharacters(session, characters).size, [session, characters])
  const looseRelics = relics.filter((relic) => !relic.equippedBy)
  const knowsLocks = relics.some((relic) => relic.locked != null)

  const setRules = (changes: Partial<KeepRules>) => SalvagerController.setOptions({ rules: { ...rules, ...changes } })
  const shares = [
    { label: t(($) => $.Rules.Planned), value: rules.planned, onChange: (planned: number) => setRules({ planned }) },
    ...Object.values(TierGroup).map((group) => ({
      label: t(($) => $.Rules[group]),
      value: rules.tiers[group],
      onChange: (share: number) => setRules({ tiers: { ...rules.tiers, [group]: share } }),
    })),
  ]
  const inEffect = toPercent(keepShare({ group: DemandGroup.PLANNED }, options))

  return (
    <div className={classes.sections}>
      <section className={classes.stack}>
        <OptionSwitch option='farmForPlanned' label={t(($) => $.FarmForPlanned)} hint={t(($) => $.FarmForPlannedHint)} />
        <OptionSwitch
          option='considerTopTier'
          label={t(($) => $.ConsiderTopTier) /* Keep relics for characters you don't have */}
          hint={t(($) => $.ConsiderTopTierHint, { count: unownedCount, date: TIERS_UPDATED })}
        />
        <OptionSwitch
          option='protectLocked'
          label={t(($) => $.ProtectLocked) /* Never salvage locked relics */}
          hint={knowsLocks
            ? t(($) => $.ProtectLockedHint, { lockedCount: looseRelics.filter((relic) => relic.locked).length, looseCount: looseRelics.length })
            : t(($) => $.NoLockData)}
          disabled={!knowsLocks}
        />
      </section>
      <section className={classes.stack}>
        <div>
          <HeaderText>{t(($) => $.Rules.Title) /* How good a drop has to be */}</HeaderText>
          <div className={classes.hint}>{t(($) => $.Rules.Hint)}</div>
        </div>
        <div className={classes.percentages}>
          {shares.map(({ label, value, onChange }) => (
            <NumberInput
              key={label}
              label={label}
              value={toPercent(value)}
              min={1}
              max={100}
              suffix='%'
              allowDecimal={false}
              onChange={(next) => typeof next === 'number' && next >= 1 && onChange(next / 100)}
            />
          ))}
        </div>
        <NumberInput
          label={t(($) => $.Rules.Copies) /* Copies to keep */}
          description={t(($) => $.Rules.CopiesHint)}
          value={rules.copies}
          min={1}
          max={20}
          w={280}
          allowDecimal={false}
          onChange={(next) => typeof next === 'number' && next >= 1 && setRules({ copies: next })}
        />
        <NumberInput
          label={t(($) => $.Rules.Future) /* For characters you don't play */}
          description={t(($) => $.Rules.FutureHint)}
          value={rules.future}
          min={0}
          max={500}
          w={280}
          allowDecimal={false}
          onChange={(next) => typeof next === 'number' && next >= 0 && setRules({ future: next })}
        />
        {options.strictness !== 0 && <div className={classes.hint}>{t(($) => $.Rules.InEffect, { share: inEffect, count: copyLimit(options) })}</div>}
        <div>
          <Button variant='default' onClick={() => setRules(DEFAULT_SALVAGE_OPTIONS.rules)}>{t(($) => $.Rules.Reset) /* Reset to defaults */}</Button>
        </div>
      </section>
    </div>
  )
}

function OptionSwitch({ option, label, hint, disabled }: {
  option: keyof { [K in keyof SalvageOptions as SalvageOptions[K] extends boolean ? K : never]: true },
  label: string,
  hint: string,
  disabled?: boolean,
}) {
  const { options } = useSalvagerSession()
  return (
    <Switch
      label={label}
      description={hint}
      checked={options[option] && !disabled}
      disabled={disabled}
      onChange={(event) => SalvagerController.setOptions({ [option]: event.currentTarget.checked })}
    />
  )
}
