import {
  Button,
  Text,
} from '@mantine/core'
import { modals } from '@mantine/modals'
import { IconInfoCircle } from '@tabler/icons-react'
import type { TFunction } from 'i18next'
import i18next from 'i18next'
import styles from 'lib/characterPreview/DPSScoreDisclaimer.module.css'
import { SettingOptions } from 'lib/constants/settingsConstants'
import { SaveState } from 'lib/state/saveState'
import { useGlobalStore } from 'lib/stores/app/appStore'
import { useTranslation } from 'react-i18next'

function handleDismiss() {
  useGlobalStore.getState().setSettings({
    ...useGlobalStore.getState().settings,
    ShowComboDmgWarning: SettingOptions.ShowComboDmgWarning.Hide,
  })
  SaveState.delayedSave()
}

function openConfirmModal(t: TFunction<'relicScorerTab', 'DPSScoreDisclaimer'>) {
  const tCommon = i18next.getFixedT(null, 'common')
  modals.openConfirmModal({
    title: (
      <Text fw={600} size='lg'>
        {t(($) => $.Confirmation.Title)}
        {/* Acknowledge and hide warning */}
      </Text>
    ),
    children: (
      <Text size='md' style={{ padding: '8px 0' }}>
        {t(($) => $.Confirmation.Body)}
        {/* I will not compare Combo DMG or DPS Score against different teams, light cones, eidolons, or versions. */}
      </Text>
    ),
    labels: { confirm: tCommon(($) => $.Confirm), cancel: tCommon(($) => $.Cancel) },
    centered: true,
    cancelProps: { variant: 'subtle' },
    onConfirm: handleDismiss,
  })
}

export function DPSScoreDisclaimer() {
  const showComboDmgWarning = useGlobalStore((s) => s.settings.ShowComboDmgWarning)
  const { t } = useTranslation('relicScorerTab', { keyPrefix: 'DPSScoreDisclaimer' })

  if (showComboDmgWarning === SettingOptions.ShowComboDmgWarning.Hide) return null

  const header = (
    <>
      <IconInfoCircle size={18} color='var(--primary-default)' />
      <span>{t(($) => $.Title)}</span>
    </>
  )

  const content = (
    <div className={styles.content}>
      <ul className={styles.bulletList}>
        <li>
          <Text size='md'>
            {t(($) => $.Body.l1)}
          </Text>
        </li>
        <li>
          <Text size='md'>
            {t(($) => $.Body.l2)}
          </Text>
        </li>
        <li>
          <Text size='md'>
            {t(($) => $.Body.l3)}
          </Text>
        </li>
        <li>
          <Text size='md'>
            {t(($) => $.Body.l4)}
          </Text>
        </li>
      </ul>

      <Button
        size='sm'
        variant='default'
        onClick={() => openConfirmModal(t)}
      >
        {t(($) => $.ButtonText)}
      </Button>
    </div>
  )

  return (
    <details className={styles.wrapper}>
      <summary className={styles.header}>{header}</summary>
      {content}
    </details>
  )
}
