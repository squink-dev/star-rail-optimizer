import {
  Button,
  Drawer,
} from '@mantine/core'
import { modals } from '@mantine/modals'
import {
  IconExternalLink,
  IconFileImport,
} from '@tabler/icons-react'
import sampleSave from 'data/sample-save.json' with { type: 'json' }
import {
  OpenCloseIDs,
  useOpenClose,
} from 'lib/hooks/useOpenClose'
import { Message } from 'lib/interactions/message'
import classes from 'lib/overlays/drawers/GettingStartedDrawer.module.css'
import * as persistenceService from 'lib/services/persistenceService'
import { SaveState } from 'lib/state/saveState'
import {
  Trans,
  useTranslation,
} from 'react-i18next'
import { type HsrOptimizerSaveFormat } from 'types/store'

const GUIDES_URL = 'https://github.com/fribbels/hsr-optimizer/blob/main/docs/guides/en'
const GUIDES = [
  { key: 'Optimizer', file: 'optimizer' },
  { key: 'Relics', file: 'relics-tab' },
  { key: 'StatScore', file: 'stat-score' },
  { key: 'DpsScore', file: 'dps-score' },
  { key: 'Rotations', file: 'advanced-rotations' },
  { key: 'Troubleshooting', file: 'troubleshooting' },
] as const

export function GettingStartedDrawer() {
  const { t } = useTranslation('getStartedTab')
  const { t: tCommon } = useTranslation('common')

  const { close: closeBeginnerDrawer, isOpen: isOpenBeginnerDrawer } = useOpenClose(OpenCloseIDs.GETTING_STARTED_DRAWER)

  function loadSample() {
    // Manually save for test files
    persistenceService.loadSaveData(JSON.parse(JSON.stringify(sampleSave)) as HsrOptimizerSaveFormat, false)
    SaveState.save()
    Message.success(t(($) => $.Sample.Loaded) /* Sample data loaded */)
  }

  return (
    <Drawer
      title={t(($) => $.Title)} /* Help */
      position='right'
      onClose={closeBeginnerDrawer}
      opened={isOpenBeginnerDrawer}
      size={360}
    >
      {isOpenBeginnerDrawer && (
        <div className={classes.help}>
          <section>
            <h3>{t(($) => $.Guides.Title) /* Guides */}</h3>
            <ul>
              {GUIDES.map(({ key, file }) => (
                <li key={key}>
                  <a href={`${GUIDES_URL}/${file}.md`} target='_blank' rel='noreferrer'>
                    {t(($) => $.Guides[key])}
                    <IconExternalLink size={15} />
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3>{t(($) => $.Sample.Title) /* Sample data */}</h3>
            <p>{t(($) => $.Sample.Text) /* Look around with a sample account. It replaces your current data. */}</p>
            <Button
              variant='default'
              leftSection={<IconFileImport size={16} />}
              onClick={() =>
                modals.openConfirmModal({
                  title: t(($) => $.Sample.ConfirmTitle), /* Replace your data with the sample account? */
                  children: t(($) => $.Sample.ConfirmText),
                  labels: { confirm: t(($) => $.Sample.Button), cancel: tCommon(($) => $.Cancel) },
                  centered: true,
                  onConfirm: loadSample,
                })}
            >
              {t(($) => $.Sample.Button) /* Load sample data */}
            </Button>
          </section>

          <p className={classes.credit}>
            <Trans t={t} i18nKey={($) => $.Credit}>
              Built on <a href='https://github.com/fribbels/hsr-optimizer' target='_blank' rel='noreferrer'>Fribbels&apos; Star Rail Optimizer</a>, MIT license.
            </Trans>
          </p>
        </div>
      )}
    </Drawer>
  )
}
