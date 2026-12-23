import {
  Button,
  TextInput,
  UnstyledButton,
} from '@mantine/core'
import {
  IconPlus,
  IconSearch,
} from '@tabler/icons-react'
import { PartsArray } from 'lib/constants/constants'
import { Message } from 'lib/interactions/message'
import { useSceneCharacter } from 'lib/layout/useSceneCharacter'
import { useCharacterModalStore } from 'lib/overlays/modals/characterModalStore'
import { Assets } from 'lib/rendering/assets'
import { getGameMetadata } from 'lib/state/gameMetadata'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import { useRelicStore } from 'lib/stores/relic/relicStore'
import { AppPages } from 'lib/tabs/navigation/constants'
import { navigateTo } from 'lib/tabs/navigation/utils'
import { CharacterTabController } from 'lib/tabs/tabCharacters/characterTabController'
import { useCharacterTabStore } from 'lib/tabs/tabCharacters/useCharacterTabStore'
import classes from 'lib/tabs/tabHome/HomeTab.module.css'
import { switchToCharacter } from 'lib/tabs/tabOptimizer/optimizerForm/optimizerFormActions'
import { validateUuid } from 'lib/utils/miscUtils'
import {
  type SubmitEvent,
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { Character } from 'types/character'

const MAX_ENHANCE = 15

export function HomeTab() {
  const characters = useCharacterStore((s) => s.characters)
  const selectedId = useSceneCharacter()
  const selected = characters.find((character) => character.id === selectedId) ?? characters[0]

  return (
    <div className={classes.home}>
      {selected ? <Hero character={selected} /> : <EmptyHero />}
      <div className={classes.lower}>
        {selected && <Roster characters={characters} selectedId={selected.id} />}
        <aside className={classes.side}>
          <Inventory />
          <PlayerLookup />
        </aside>
      </div>
    </div>
  )
}

function countRelics(character: Character): number {
  return PartsArray.filter((part) => character.equipped?.[part]).length
}

function openCharacterModal() {
  useCharacterModalStore.getState().openOverlay({ initialForm: null, onOk: CharacterTabController.onCharacterModalOk })
}

function Hero({ character }: { character: Character }) {
  const { t } = useTranslation('hometab', { keyPrefix: 'Hero' })
  const { t: tCommon } = useTranslation('common')
  const { t: tCharacters } = useTranslation('gameData', { keyPrefix: 'Characters' })
  const { t: tLightCones } = useTranslation('gameData', { keyPrefix: 'Lightcones' })
  const metadata = getGameMetadata().characters[character.id]
  const { lightCone, lightConeSuperimposition, characterEidolon } = character.form

  return (
    <section className={classes.hero}>
      <h1 className={classes.heroName}>{tCharacters(($) => $[character.id].Name)}</h1>
      <div className={classes.heroFacts}>
        <img src={Assets.getPath(metadata.path)} alt={metadata.path} width={26} height={26} />
        <img src={Assets.getElement(metadata.element)} alt={metadata.element} width={26} height={26} />
        <span>{tCommon(($) => $.EidolonNShort, { eidolon: characterEidolon })}</span>
        {lightCone && (
          <span>
            {`${tLightCones(($) => $[lightCone].Name)} ${tCommon(($) => $.SuperimpositionNShort, { superimposition: lightConeSuperimposition })}`}
          </span>
        )}
      </div>
      <p className={classes.heroRelics}>{t(($) => $.Relics, { count: countRelics(character) }) /* {{count}} of 6 relics equipped */}</p>
      <div className={classes.actions}>
        <Button
          size='md'
          onClick={() => {
            navigateTo(AppPages.OPTIMIZER)
            switchToCharacter(character.id)
          }}
        >
          {t(($) => $.Optimize) /* Optimize */}
        </Button>
        <Button
          size='md'
          variant='default'
          onClick={() => {
            useCharacterTabStore.getState().setFocusCharacter(character.id)
            navigateTo(AppPages.CHARACTERS)
          }}
        >
          {t(($) => $.ViewBuild) /* View build */}
        </Button>
      </div>
    </section>
  )
}

function EmptyHero() {
  const { t } = useTranslation('hometab', { keyPrefix: 'Empty' })
  return (
    <section className={classes.hero}>
      <h1 className={classes.emptyTitle}>{t(($) => $.Title) /* Import your relics to start */}</h1>
      <p className={classes.emptyText}>{t(($) => $.Description)}</p>
      <div className={classes.actions}>
        <Button size='md' onClick={() => navigateTo(AppPages.IMPORT)}>{t(($) => $.Import) /* Import relics */}</Button>
        <Button size='md' variant='default' onClick={openCharacterModal}>{t(($) => $.Add) /* Add a character by hand */}</Button>
      </div>
    </section>
  )
}

function Roster({ characters, selectedId }: { characters: Character[], selectedId: string }) {
  const { t } = useTranslation('hometab', { keyPrefix: 'Roster' })
  const { t: tCommon } = useTranslation('common')
  const { t: tCharacters } = useTranslation('gameData', { keyPrefix: 'Characters' })

  return (
    <section className={classes.roster}>
      <h2 className={classes.heading}>{t(($) => $.Title) /* Characters */}</h2>
      <div className={classes.cards}>
        {characters.map((character) => {
          const missing = PartsArray.length - countRelics(character)
          const rarity = getGameMetadata().characters[character.id]?.rarity
          return (
            <UnstyledButton
              key={character.id}
              className={classes.card}
              data-rarity={rarity}
              aria-pressed={character.id === selectedId}
              onClick={() => switchToCharacter(character.id)}
            >
              <img src={Assets.getCharacterPreviewById(character.id)} alt='' loading='lazy' className={classes.cardArt} />
              <span className={classes.cardText}>
                <span className={classes.cardName}>{tCharacters(($) => $[character.id].Name)}</span>
                <span className={classes.cardMeta}>
                  {tCommon(($) => $.EidolonNShort, { eidolon: character.form.characterEidolon })}
                  {missing > 0 && <span className={classes.missing}>{t(($) => $.MissingRelics, { count: missing }) /* Missing {{count}} */}</span>}
                </span>
              </span>
            </UnstyledButton>
          )
        })}
        <UnstyledButton className={classes.addCard} onClick={openCharacterModal}>
          <IconPlus size={22} />
          {t(($) => $.Add) /* Add character */}
        </UnstyledButton>
      </div>
    </section>
  )
}

function Inventory() {
  const { t } = useTranslation('hometab', { keyPrefix: 'Inventory' })
  const relics = useRelicStore((s) => s.relics)
  const counts = useMemo(() => {
    const equipped = relics.filter((relic) => relic.equippedBy).length
    return {
      equipped,
      loose: relics.length - equipped,
      unleveled: relics.filter((relic) => relic.enhance < MAX_ENHANCE).length,
    }
  }, [relics])

  if (!relics.length) return null

  const rows = [
    { label: t(($) => $.Total), value: relics.length }, /* Total */
    { label: t(($) => $.Equipped), value: counts.equipped }, /* Equipped */
    { label: t(($) => $.Loose), value: counts.loose }, /* Not equipped */
    { label: t(($) => $.Unleveled), value: counts.unleveled }, /* Below +15 */
  ]

  return (
    <section className={classes.panel}>
      <h2 className={classes.heading}>{t(($) => $.Title) /* Relics */}</h2>
      <dl className={classes.stats}>
        {rows.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Button fullWidth variant='default' onClick={() => navigateTo(AppPages.SALVAGER)}>{t(($) => $.Salvage) /* Review unequipped relics */}</Button>
      <Button fullWidth variant='default' onClick={() => navigateTo(AppPages.IMPORT)}>{t(($) => $.Import) /* Update from the game */}</Button>
    </section>
  )
}

function PlayerLookup() {
  const { t } = useTranslation('hometab', { keyPrefix: 'Lookup' })
  const [uid, setUid] = useState('')

  function search(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const validated = validateUuid(uid)
    if (!validated) return Message.warning(t(($) => $.Invalid) /* Enter the 9-digit UID shown in the game */)
    navigateTo(AppPages.SHOWCASE, new URLSearchParams({ id: validated }))
  }

  return (
    <form className={classes.panel} onSubmit={search}>
      <h2 className={classes.heading}>
        <label htmlFor='home-uid'>{t(($) => $.Title) /* Look up a player */}</label>
      </h2>
      <div className={classes.lookup}>
        <TextInput
          id='home-uid'
          size='sm'
          inputMode='numeric'
          enterKeyHint='search'
          placeholder={t(($) => $.Placeholder) /* UID */}
          value={uid}
          onChange={(event) => setUid(event.currentTarget.value)}
        />
        <Button type='submit' size='sm' variant='default' aria-label={t(($) => $.Search) /* Search */}>
          <IconSearch size={16} />
        </Button>
      </div>
    </form>
  )
}
