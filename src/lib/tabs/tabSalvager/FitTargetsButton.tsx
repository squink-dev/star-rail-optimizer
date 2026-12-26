import {
  Button,
  Modal,
  NumberInput,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import {
  JUDGED_TIERS,
  TIERS_UPDATED,
} from 'lib/relics/salvage/characterTiers'
import {
  DEFAULT_FIT_TARGETS,
  type FitTargets,
} from 'lib/relics/salvage/salvageTypes'
import {
  SalvagerController,
  useSalvagerSession,
} from 'lib/tabs/tabSalvager/salvagerController'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { HeaderText } from 'lib/ui/HeaderText'
import { useTranslation } from 'react-i18next'

/** Opens the fit percentages each kind of character needs. */
export function FitTargetsButton() {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'FitTargets' })
  const { fit } = useSalvagerSession().options
  const [opened, { open, close }] = useDisclosure(false)
  const save = (changes: Partial<FitTargets>) => SalvagerController.setOptions({ fit: { ...fit, ...changes } })

  return (
    <div>
      <Button variant='default' onClick={open}>{t(($) => $.Open) /* Customize percentages */}</Button>
      <div className={classes.hint} style={{ marginTop: 8 }}>{t(($) => $.OpenHint)}</div>
      <Modal opened={opened} onClose={close} title={t(($) => $.Title) /* Fit a relic needs */} centered size={460}>
        <div className={classes.fitTargets}>
          <section className={classes.stack}>
            <div>
              <HeaderText>{t(($) => $.Used) /* Characters you use */}</HeaderText>
              <div className={classes.hint}>{t(($) => $.UsedHint)}</div>
            </div>
            <div className={classes.percentages}>
              <TargetInput label={t(($) => $.UsedMin)} value={fit.usedMin} max={fit.usedMax} onChange={(usedMin) => save({ usedMin })} />
              <TargetInput label={t(($) => $.UsedMax)} value={fit.usedMax} min={fit.usedMin} onChange={(usedMax) => save({ usedMax })} />
            </div>
          </section>
          <section className={classes.stack}>
            <HeaderText>{t(($) => $.Planned) /* Planned pulls */}</HeaderText>
            <div className={classes.percentages}>
              <TargetInput label={t(($) => $.PlannedAll)} value={fit.planned} onChange={(planned) => save({ planned })} />
            </div>
          </section>
          <section className={classes.stack}>
            <div>
              <HeaderText>{t(($) => $.Others) /* Everyone else, by tier */}</HeaderText>
              <div className={classes.hint}>{t(($) => $.OthersHint, { date: TIERS_UPDATED })}</div>
            </div>
            <div className={classes.percentages}>
              {JUDGED_TIERS.map((tier) => (
                <TargetInput
                  key={tier}
                  label={tier}
                  value={fit.tiers[tier]}
                  onChange={(value) => save({ tiers: { ...fit.tiers, [tier]: value } })}
                />
              ))}
            </div>
            <div style={{ width: 204 }}>
              <TargetInput
                label={t(($) => $.OwnedLeniency) /* Less for characters you own */}
                value={fit.ownedLeniency}
                max={50}
                onChange={(ownedLeniency) => save({ ownedLeniency })}
              />
            </div>
          </section>
          <section className={classes.stack}>
            <div>
              <HeaderText>{t(($) => $.Spares) /* Spares to keep */}</HeaderText>
              <div className={classes.hint}>{t(($) => $.SparesHint)}</div>
            </div>
            <div className={classes.percentages}>
              {(['used', 'planned', 'others'] as const).map((group) => (
                <TargetInput
                  key={group}
                  label={t(($) => $.SpareGroups[group])}
                  value={fit.spares[group]}
                  min={1}
                  max={20}
                  step={1}
                  suffix=''
                  onChange={(value) => save({ spares: { ...fit.spares, [group]: value } })}
                />
              ))}
            </div>
          </section>
          <Button variant='default' onClick={() => save(DEFAULT_FIT_TARGETS)}>{t(($) => $.Reset) /* Reset to defaults */}</Button>
        </div>
      </Modal>
    </div>
  )
}

function TargetInput({ label, value, min = 0, max = 100, step = 5, suffix = '%', onChange }: {
  label: string,
  value: number,
  min?: number,
  max?: number,
  step?: number,
  suffix?: string,
  onChange: (value: number) => void,
}) {
  return (
    <NumberInput
      label={label}
      value={value}
      min={min}
      max={max}
      step={step}
      suffix={suffix}
      allowDecimal={false}
      allowNegative={false}
      onChange={(next) => {
        // While typing, the text can be empty or outside the limits
        if (typeof next === 'number' && next >= min && next <= max) onChange(next)
      }}
    />
  )
}
