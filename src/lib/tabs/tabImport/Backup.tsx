import { Button } from '@mantine/core'
import { modals } from '@mantine/modals'
import {
  IconDownload,
  IconTrash,
  IconUpload,
} from '@tabler/icons-react'
import { Message } from 'lib/interactions/message'
import * as persistenceService from 'lib/services/persistenceService'
import { SaveState } from 'lib/state/saveState'
import classes from 'lib/tabs/tabImport/ImportTab.module.css'
import { consoleWarnWrapper } from 'lib/utils/miscUtils'
import {
  type ChangeEvent,
  useRef,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { HsrOptimizerSaveFormat } from 'types/store'

// https://web.dev/patterns/files/save-a-file
const saveFile = async (blob: Blob, suggestedName: string) => {
  // Feature detection. The API needs to be supported and the app not run in an iframe.
  const supportsFileSystemAccess = 'showSaveFilePicker' in window
    && (() => {
      try {
        return window.self === window.top
      } catch {
        return false
      }
    })()
  // If the File System Access API is supported…
  if (supportsFileSystemAccess) {
    try {
      // Show the file save dialog.
      const handle = await window.showSaveFilePicker({
        suggestedName,
        types: [{
          description: 'JSON',
          accept: { 'text/json': ['.json'] },
        }],
      })
      // Write the blob to the file.
      const writable = await handle.createWritable()
      await writable.write(blob)
      await writable.close()
    } catch (err: unknown) {
      consoleWarnWrapper(err)
    }
  } else {
    // Fallback if the File System Access API is not supported…
    // Create the blob URL.
    const blobURL = URL.createObjectURL(blob)
    // Create the `<a download>` element and append it invisibly.
    const a = document.createElement('a')
    a.href = blobURL
    a.download = suggestedName
    a.style.display = 'none'
    document.body.append(a)
    // Programmatically click the element.
    a.click()
    // Revoke the blob URL and remove the element.
    setTimeout(() => {
      URL.revokeObjectURL(blobURL)
      a.remove()
    }, 1000)
  }
}

/** Scanner files name their source and lack the lists a save has. */
function parseSave(text: string): HsrOptimizerSaveFormat | null {
  try {
    const json = JSON.parse(text) as HsrOptimizerSaveFormat & { fileType?: string, source?: string }
    if (json.fileType || json.source || !json.relics || !json.characters) return null
    return json
  } catch {
    return null
  }
}

export function Backup() {
  const { t } = useTranslation('importSaveTab')
  const { t: tCommon } = useTranslation('common')
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function saveClicked() {
    const stateString = SaveState.save()
    if (!stateString) return
    await saveFile(new Blob([stateString], { type: 'text/json;charset=utf-8' }), 'star-rail-optimizer-save.json')
  }

  async function fileChosen(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    const save = parseSave(await file.text())
    input.value = ''
    if (!save) return Message.error(t(($) => $.LoadData.Stage2.ErrorMsg))

    modals.openConfirmModal({
      title: t(($) => $.Backup.LoadTitle), /* Replace your data with this backup? */
      children: t(($) => $.LoadData.Stage2.Label, { relicCount: save.relics.length, characterCount: save.characters.length }),
      labels: { confirm: t(($) => $.LoadData.Stage2.ButtonText), cancel: tCommon(($) => $.Cancel) },
      centered: true,
      onConfirm: () => {
        persistenceService.loadSaveFile(save)
        SaveState.save()
        Message.success(t(($) => $.Backup.Loaded) /* Backup loaded */)
      },
    })
  }

  function clearClicked() {
    modals.openConfirmModal({
      title: t(($) => $.ClearData.WarningTitle),
      children: t(($) => $.ClearData.WarningDescription),
      labels: { confirm: t(($) => $.ClearData.ButtonText), cancel: tCommon(($) => $.Cancel) },
      confirmProps: { color: 'red' },
      centered: true,
      onConfirm: () => {
        persistenceService.resetAll()
        Message.success(t(($) => $.ClearData.SuccessMessage) /* Cleared data */)
      },
    })
  }

  return (
    <section className={classes.panel}>
      <h2>{t(($) => $.Backup.Title) /* Backup */}</h2>
      <p className={classes.hint}>{t(($) => $.Backup.Summary) /* Everything is stored in this browser only. */}</p>
      <input type='file' accept='.json' ref={fileInputRef} hidden onChange={(e) => void fileChosen(e)} />
      <Button variant='default' leftSection={<IconDownload size={16} />} onClick={() => void saveClicked()}>
        {t(($) => $.Backup.Save) /* Save a backup */}
      </Button>
      <Button variant='default' leftSection={<IconUpload size={16} />} onClick={() => fileInputRef.current?.click()}>
        {t(($) => $.Backup.Load) /* Load a backup */}
      </Button>
      <Button variant='subtle' color='red' leftSection={<IconTrash size={16} />} onClick={clearClicked}>
        {t(($) => $.Backup.Clear) /* Delete all data */}
      </Button>
    </section>
  )
}
