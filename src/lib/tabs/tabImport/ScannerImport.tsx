import {
  Button,
  Checkbox,
  TextInput,
  Tooltip,
} from '@mantine/core'
import { modals } from '@mantine/modals'
import { IconUpload } from '@tabler/icons-react'
import {
  type HoyolabData,
  hoyolabParser,
} from 'lib/importer/hoyoLabFormatParser'
import {
  ScannerSourceToParser,
  ValidScannerSources,
} from 'lib/importer/importConfig'
import { type ScannerParserJson } from 'lib/importer/kelzFormatParser'
import { Message } from 'lib/interactions/message'
import * as persistenceService from 'lib/services/persistenceService'
import { SaveState } from 'lib/state/saveState'
import {
  getCharacterById,
  getCharacters,
} from 'lib/stores/character/characterStore'
import { AppPages } from 'lib/tabs/navigation/constants'
import { navigateTo } from 'lib/tabs/navigation/utils'
import classes from 'lib/tabs/tabImport/ImportTab.module.css'
import { useScannerState } from 'lib/tabs/tabImport/ScannerWebsocketClient'
import {
  useRef,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { CharacterId } from 'types/character'
import type { Form } from 'types/form'
import type { Relic } from 'types/relic'

type ParsedCharacter = {
  characterId: CharacterId,
  characterLevel: number,
  lightConeLevel: number,
}

// Parsing and merging block the page, so let the loading state paint first
const PAINT_DELAY_MS = 100

enum Stages {
  LOAD_FILE = 0,
  CONFIRM_DATA = 1,
  FINISHED = 2,
}

/** Reads a scanner file, then asks what to take from it. */
export function ScannerImport() {
  const { t } = useTranslation('importSaveTab')
  const { t: tCommon } = useTranslation('common')
  const [currentStage, setCurrentStage] = useState<Stages>(Stages.LOAD_FILE)
  const [currentRelics, setCurrentRelics] = useState<Relic[]>([])
  const [currentCharacters, setCurrentCharacters] = useState<ParsedCharacter[] | undefined>([])
  const [currentReconRelics, setCurrentReconRelics] = useState<Relic['id'][] | undefined>([])
  const [loading1, setLoading1] = useState(false)
  const [loading2, setLoading2] = useState(false)
  const [onlyImportExisting, setOnlyImportExisting] = useState(false)
  const isLiveImporting = useScannerState((s) => s.connected && s.ingest)
  const [dragging, setDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function beforeUpload(file: Blob) {
    const reader = new FileReader()
    reader.readAsText(file)
    reader.onload = () => {
      const fileUploadText = String(reader.result)
      void uploadedText(fileUploadText)
    }
  }

  function uploadedText(text: string) {
    try {
      const json = JSON.parse(text) as (ScannerParserJson & { data: never }) | (HoyolabData & { source: never })

      setLoading1(true)

      if (!json) {
        throw new Error(t(($) => $.Import.ErrorMsg.InvalidJson) /* Invalid JSON */)
      }

      if (json.data) {
        // Hoyolab import
        const out = hoyolabParser(json)
        const relics = out.relics as Relic[]
        const characters = out.characters
        characters.forEach((c) => {
          c.characterLevel = 80
          c.lightConeLevel = 80
        })
        setTimeout(() => {
          setCurrentCharacters(characters)
          setCurrentRelics(relics)
          setCurrentReconRelics(undefined)
          setCurrentStage(Stages.CONFIRM_DATA)
          setLoading1(false)
        }, PAINT_DELAY_MS)

        return
      }

      if (!ValidScannerSources.includes(json.source)) {
        throw new Error(t(($) => $.Import.ErrorMsg.InvalidFile) /* Invalid scanner file */)
      }

      const parser = ScannerSourceToParser[json.source]
      const output = parser.parse(json as ScannerParserJson)
      const characters: ParsedCharacter[] = output.characters
      const relics: Relic[] = output.relics
      const reconRelics = output.recon_relics

      characters.forEach((c) => {
        c.characterLevel = 80
        c.lightConeLevel = 80
      })

      setTimeout(() => {
        setLoading1(false)
        setCurrentRelics(relics)
        setCurrentCharacters(characters)
        setCurrentReconRelics(reconRelics)
        setCurrentStage(Stages.CONFIRM_DATA)
        setOnlyImportExisting(false)
      }, PAINT_DELAY_MS)
    } catch (e) {
      console.error(e)
      setLoading1(false)
      if (e instanceof SyntaxError) {
        Message.error(t(($) => $.Import.ErrorMsg.InvalidJson), /* This file can't be read. Choose the .json file your scanner saved. */ 10)
      } else {
        Message.error(t(($) => $.Import.ErrorMsg.Fragment) + (e instanceof Error ? e.message : t(($) => $.Import.ErrorMsg.Unknown)), 10)
      }
    }
  }

  function mergeRelicsConfirmed() {
    setLoading2(true)
    setTimeout(() => {
      persistenceService.mergeRelics(currentRelics, [], currentReconRelics)
      SaveState.delayedSave()

      setTimeout(() => {
        setLoading2(false)
        setCurrentStage(Stages.FINISHED)
      }, 100)
    }, PAINT_DELAY_MS)
  }

  function mergeCharactersConfirmed() {
    setLoading2(true)
    setTimeout(() => {
      const charactersToImport = onlyImportExisting
        ? currentCharacters?.filter((char) => getCharacterById(char.characterId))
        : currentCharacters

      persistenceService.mergeRelics(currentRelics, (charactersToImport ?? []) as Form[], currentReconRelics)
      SaveState.delayedSave()

      setTimeout(() => {
        setLoading2(false)
        setCurrentStage(Stages.FINISHED)
      }, 100)
    }, PAINT_DELAY_MS)
  }

  if (currentStage === Stages.LOAD_FILE) {
    return (
      <section className={classes.panel}>
        <h2>{t(($) => $.Import.Upload.Title) /* Import a scan */}</h2>
        <Tooltip label={t(($) => $.Import.LiveImport.ImportDisabledHint)} disabled={!isLiveImporting} multiline w={280}>
          <div
            className={classes.dropzone}
            data-dragging={dragging || undefined}
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(!isLiveImporting)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              const file = e.dataTransfer.files[0]
              if (file && !isLiveImporting) beforeUpload(file)
            }}
          >
            <input
              type='file'
              accept='.json'
              ref={fileInputRef}
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) beforeUpload(file)
                e.target.value = ''
              }}
            />
            <Button
              size='md'
              disabled={isLiveImporting}
              leftSection={<IconUpload size={18} />}
              loading={loading1}
              onClick={() => fileInputRef.current?.click()}
            >
              {t(($) => $.Import.Upload.Button) /* Choose a scan file */}
            </Button>
            <span className={classes.hint}>{t(($) => $.Import.Upload.Drop) /* or drop the .json file here */}</span>
            <TextInput
              className={classes.paste}
              aria-label={t(($) => $.Import.Stage1.Placeholder)}
              placeholder={t(($) => $.Import.Stage1.Placeholder) /* Paste json file contents */}
              value=''
              disabled={loading1 || isLiveImporting}
              onChange={(e) => {
                const text = e.target.value
                try {
                  JSON.parse(text)
                  uploadedText(text)
                } catch {
                  // Not valid json, ignore
                }
              }}
            />
          </div>
        </Tooltip>
      </section>
    )
  }

  const startOver = (
    <Button variant='default' disabled={loading2} onClick={() => setCurrentStage(Stages.LOAD_FILE)}>
      {t(($) => $.Import.Upload.Another) /* Choose another file */}
    </Button>
  )

  if (currentStage === Stages.FINISHED) {
    return (
      <section className={classes.panel}>
        <h2>{t(($) => $.Import.Finished.Title) /* Import finished */}</h2>
        <div className={classes.buttons}>
          <Button onClick={() => navigateTo(AppPages.OPTIMIZER)}>{t(($) => $.Import.Finished.Optimize) /* Open the optimizer */}</Button>
          <Button variant='default' onClick={() => navigateTo(AppPages.SALVAGER)}>{t(($) => $.Import.Finished.Salvage) /* Review relics to salvage */}</Button>
          {startOver}
        </div>
      </section>
    )
  }

  const counts = { relicCount: currentRelics.length, characterCount: currentCharacters?.length ?? 0 }

  return (
    <section className={classes.panel}>
      <h2>{t(($) => $.Import.Stage2.FileInfo, counts)}</h2>
      <div className={classes.choices}>
        <div className={classes.choice}>
          <p>{t(($) => $.Import.Choice.Relics) /* Update your relics and keep the builds you made here. */}</p>
          <Button onClick={mergeRelicsConfirmed} loading={loading2}>{t(($) => $.Import.Stage2.RelicsImport.ButtonText, counts)}</Button>
        </div>
        {counts.characterCount > 0 && (
          <div className={classes.choice}>
            <p>{t(($) => $.Import.Choice.Characters) /* Also update characters, and replace the builds here with the ones equipped in the game. */}</p>
            {getCharacters().length > 0 && (
              <Checkbox
                checked={onlyImportExisting}
                disabled={loading2}
                onChange={(e) => setOnlyImportExisting(e.currentTarget.checked)}
                label={t(($) => $.Import.Stage2.CharactersImport.OnlyImportExisting) /* Only import existing characters */}
              />
            )}
            <Button
              loading={loading2}
              onClick={() => {
                // Nothing to overwrite on a first import
                if (!getCharacters().length) return mergeCharactersConfirmed()
                modals.openConfirmModal({
                  title: t(($) => $.Import.Stage2.CharactersImport.WarningTitle),
                  children: t(($) => $.Import.Stage2.CharactersImport.WarningDescription),
                  labels: { confirm: tCommon(($) => $.Yes), cancel: tCommon(($) => $.Cancel) },
                  centered: true,
                  onConfirm: mergeCharactersConfirmed,
                })
              }}
            >
              {t(($) => $.Import.Stage2.CharactersImport.ButtonText, counts)}
            </Button>
          </div>
        )}
      </div>
      <div>{startOver}</div>
    </section>
  )
}
