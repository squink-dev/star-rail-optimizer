import {
  Button,
  Switch,
  TextInput,
  Tooltip,
} from '@mantine/core'
import { IconRefresh } from '@tabler/icons-react'
import classes from 'lib/tabs/tabImport/ImportTab.module.css'
import {
  DEFAULT_WEBSOCKET_URL,
  useScannerState,
} from 'lib/tabs/tabImport/ScannerWebsocketClient'
import { useTranslation } from 'react-i18next'

const GUIDE_URL = 'https://github.com/fribbels/hsr-optimizer/blob/main/docs/guides/en/live-import.md'

export function LiveImport() {
  const { t } = useTranslation('importSaveTab', { keyPrefix: 'Import.LiveImport' })
  const s = useScannerState()

  return (
    <section className={classes.panel}>
      <div className={classes.panelHeader}>
        <h2>{t(($) => $.Heading) /* Live import */}</h2>
        {s.ingest && (
          <Tooltip label={t(($) => $.DisconnectedHint)} disabled={s.connected} multiline w={240}>
            <span className={s.connected ? classes.online : classes.offline}>{s.connected ? t(($) => $.Connected) : t(($) => $.Disconnected)}</span>
          </Tooltip>
        )}
      </div>
      <p className={classes.hint}>
        {t(($) => $.Summary) /* Keeps this app in step with the game while Reliquary Archiver is running. */}{' '}
        <a href={GUIDE_URL} target='_blank' rel='noreferrer'>{t(($) => $.Guide) /* Setup guide */}</a>
      </p>
      <Switch
        label={t(($) => $.EnableShort) /* Live import */}
        checked={s.ingest}
        onChange={(e) => s.setIngest(e.currentTarget.checked)}
      />
      {s.ingest && (
        <>
          <Switch
            label={t(($) => $.UpdateCharacters)}
            checked={s.ingestCharacters}
            onChange={(e) => s.setIngestCharacters(e.currentTarget.checked)}
          />
          {s.ingestCharacters && (
            <Switch
              className={classes.nested}
              label={t(($) => $.OnlyExistingCharacters)}
              description={t(($) => $.OnlyExistingCharactersTooltip)}
              checked={s.ingestOnlyExistingCharacters}
              onChange={(e) => s.setIngestOnlyExistingCharacters(e.currentTarget.checked)}
            />
          )}
          <Switch
            label={t(($) => $.UpdateWarpResources)}
            checked={s.ingestWarpResources}
            onChange={(e) => s.setIngestWarpResources(e.currentTarget.checked)}
          />
          <div className={classes.url}>
            <TextInput
              label={t(($) => $.AdvancedSettings.WebsocketUrl)}
              value={s.websocketUrl}
              onChange={(e) => s.setWebsocketUrl(e.target.value)}
            />
            <Tooltip label={t(($) => $.AdvancedSettings.WebsocketUrlReset)}>
              <Button variant='default' aria-label={t(($) => $.AdvancedSettings.WebsocketUrlReset)} onClick={() => s.setWebsocketUrl(DEFAULT_WEBSOCKET_URL)}>
                <IconRefresh size={16} />
              </Button>
            </Tooltip>
          </div>
        </>
      )}
    </section>
  )
}
