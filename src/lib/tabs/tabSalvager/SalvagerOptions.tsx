import {
  SegmentedControl,
  Slider,
  Switch,
} from '@mantine/core'
import { BUILD_TOLERANCE } from 'lib/relics/salvage/buildCheck'
import {
  Tier,
  TIERS_UPDATED,
} from 'lib/relics/salvage/characterTiers'
import { applyStrictness } from 'lib/relics/salvage/evaluateSalvage'
import { getUnownedCharacters } from 'lib/relics/salvage/salvageDemands'
import type {
  SalvageOptions,
  Strictness,
} from 'lib/relics/salvage/salvageTypes'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import { useRelicStore } from 'lib/stores/relic/relicStore'
import { FitTargetsButton } from 'lib/tabs/tabSalvager/FitTargetsButton'
import {
  SalvagerController,
  useSalvagerSession,
} from 'lib/tabs/tabSalvager/salvagerController'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { BuildCheckStatus } from 'lib/tabs/tabSalvager/useSalvageResults'
import { useSalvagerNames } from 'lib/tabs/tabSalvager/useSalvagerNames'
import { HeaderText } from 'lib/ui/HeaderText'
import {
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { CharacterId } from 'types/character'

export function SalvagerOptions({ buildCheck, uncheckedCharacters }: { buildCheck: BuildCheckStatus, uncheckedCharacters: CharacterId[] }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Options' })
  const { characterName } = useSalvagerNames()
  const session = useSalvagerSession()
  const { options } = session
  const relics = useRelicStore((s) => s.relics)
  const characters = useCharacterStore((s) => s.characters)
  const unownedCount = useMemo(() => getUnownedCharacters(session, characters).size, [session, characters])

  const locks = useMemo(() => {
    const loose = relics.filter((relic) => !relic.equippedBy)
    return {
      known: relics.some((relic) => relic.locked != null),
      looseCount: loose.length,
      lockedCount: loose.filter((relic) => relic.locked).length,
    }
  }, [relics])

  const need = (bar: number) => Math.round(applyStrictness(bar, options.strictness))

  function buildCheckHint(): string {
    if (buildCheck === BuildCheckStatus.RUNNING) return t(($) => $.CheckBuildsRunning)
    if (buildCheck === BuildCheckStatus.FAILED) return t(($) => $.CheckBuildsFailed)
    const hint = t(($) => $.CheckBuildsHint, { percent: BUILD_TOLERANCE * 100 })
    return uncheckedCharacters.length ? `${hint} ${t(($) => $.CheckBuildsSkipped, { names: uncheckedCharacters.map(characterName).join(', ') })}` : hint
  }

  return (
    <div className={`${classes.panel} ${classes.options}`}>
      <div>
        <HeaderText>{t(($) => $.Amount) /* How much to keep */}</HeaderText>
        <SegmentedControl
          fullWidth
          size='xs'
          my={6}
          aria-label={t(($) => $.Amount)}
          value={String(options.strictness)}
          data={[
            { value: '-1', label: t(($) => $.KeepMore) /* Keep more */ },
            { value: '0', label: t(($) => $.Balanced) /* Balanced */ },
            { value: '1', label: t(($) => $.SalvageMore) /* Salvage more */ },
          ]}
          onChange={(value) => SalvagerController.setOptions({ strictness: Number(value) as Strictness })}
        />
        <div className={classes.hint}>
          {t(($) => $.AmountHint, {
            min: need(options.fit.usedMin),
            max: need(options.fit.usedMax),
            planned: need(options.fit.planned),
            top: need(options.fit.tiers[Tier.T0]),
            low: need(options.fit.tiers[Tier.T4]),
          })}
        </div>
      </div>
      <OptionSlider
        label={t(($) => $.MinChance) /* Minimum chance to level */}
        hint={t(($) => $.MinChanceHint)}
        value={Math.round(options.minChance * 100)}
        min={5}
        max={50}
        step={5}
        format={(value) => `${value}%`}
        onCommit={(value) => SalvagerController.setOptions({ minChance: value / 100 })}
      />
      <OptionSwitch
        option='protectLocked'
        label={t(($) => $.ProtectLocked) /* Keep locked relics */}
        hint={locks.known ? t(($) => $.ProtectLockedHint, { lockedCount: locks.lockedCount, looseCount: locks.looseCount }) : t(($) => $.NoLockData)}
        disabled={!locks.known}
      />
      <OptionSwitch
        option='protectLastUsable'
        label={t(($) => $.ProtectLastUsable) /* Keep the last usable piece */}
        hint={t(($) => $.ProtectLastUsableHint)}
      />
      <OptionSwitch
        option='checkBuilds'
        label={t(($) => $.CheckBuilds) /* Keep relics your best builds need */}
        hint={buildCheckHint()}
      />
      <OptionSwitch
        option='considerTopTier'
        label={t(($) => $.ConsiderTopTier) /* Keep relics for characters you don't have */}
        hint={t(($) => $.ConsiderTopTierHint, { count: unownedCount, date: TIERS_UPDATED })}
      />
      <FitTargetsButton />
    </div>
  )
}

function OptionSlider({ label, hint, value, format, onCommit, ...range }: {
  label: string,
  hint: string,
  value: number,
  min: number,
  max: number,
  step: number,
  format: (value: number) => string,
  onCommit: (value: number) => void,
}) {
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])

  return (
    <div>
      <HeaderText>{label}: {format(draft)}</HeaderText>
      <Slider {...range} value={draft} onChange={setDraft} onChangeEnd={onCommit} label={null} thumbLabel={label} my={8} />
      <div className={classes.hint}>{hint}</div>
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
