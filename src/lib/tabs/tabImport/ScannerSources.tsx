import { IconExternalLink } from '@tabler/icons-react'
import {
  DOWNTIME_VERSION,
  RELIQUARY_DOWNTIME,
} from 'lib/constants/constants'
import {
  KelzScannerConfig,
  ReliquaryArchiverConfig,
} from 'lib/importer/importConfig'
import { AppPages } from 'lib/tabs/navigation/constants'
import { navigateTo } from 'lib/tabs/navigation/utils'
import classes from 'lib/tabs/tabImport/ImportTab.module.css'
import { useTranslation } from 'react-i18next'

/** Where a scan file can come from, best option first. */
export function ScannerSources() {
  const { t } = useTranslation('importSaveTab', { keyPrefix: 'Import.Sources' })
  const { t: tStatus } = useTranslation('importSaveTab', { keyPrefix: 'Import.Stage1.ReliquaryDesc' })

  const sources = [
    {
      name: t(($) => $.Reliquary.Name), /* Reliquary Archiver */
      text: t(($) => $.Reliquary.Text),
      url: ReliquaryArchiverConfig.releases,
      status: RELIQUARY_DOWNTIME
        ? tStatus(($) => $.OfflineMsg, { version: DOWNTIME_VERSION })
        : tStatus(($) => $.OnlineMsg, { version: DOWNTIME_VERSION }),
    },
    { name: t(($) => $.Kelz.Name), text: t(($) => $.Kelz.Text), url: KelzScannerConfig.releases }, /* HSR Scanner */
    { name: t(($) => $.Hoyolab.Name), text: t(($) => $.Hoyolab.Text), url: 'https://github.com/fribbels/hsr-optimizer/discussions/403' }, /* HoYoLAB */
  ]

  return (
    <section className={classes.panel}>
      <h2>{t(($) => $.Title) /* Where to get a scan */}</h2>
      <ul className={classes.sources}>
        {sources.map(({ name, text, url, status }) => (
          <li key={name}>
            <a href={url} target='_blank' rel='noreferrer'>
              {name}
              <IconExternalLink size={15} />
            </a>
            <span>{text}</span>
            {status && <span className={RELIQUARY_DOWNTIME ? classes.offline : classes.online}>{status}</span>}
          </li>
        ))}
        <li>
          <button type='button' onClick={() => navigateTo(AppPages.SHOWCASE)}>{t(($) => $.Showcase.Name) /* Player lookup */}</button>
          <span>{t(($) => $.Showcase.Text)}</span>
        </li>
      </ul>
    </section>
  )
}
