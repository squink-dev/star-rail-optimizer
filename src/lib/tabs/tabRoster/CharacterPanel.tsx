import {
  Button,
  SegmentedControl,
  Switch,
} from '@mantine/core'
import { modals } from '@mantine/modals'
import {
  getTier,
  Tier,
} from 'lib/relics/salvage/characterTiers'
import { Assets } from 'lib/rendering/assets'
import { toggleValue } from 'lib/sets/recommendations/recommendedSetFilters'
import {
  getPrydwenBuild,
  getSpecialistSets,
  resolveSetPreference,
  type SetPreference,
} from 'lib/sets/recommendations/setPreferences'
import {
  type SetsOrnaments,
  SetsOrnamentsNames,
  type SetsRelics,
  SetsRelicsNames,
} from 'lib/sets/setConfigRegistry'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import {
  getScoringMetadata,
  useScoringStore,
} from 'lib/stores/scoring/scoringStore'
import type { RosterEntry } from 'lib/tabs/tabRoster/CharactersSection'
import { openInOptimizer } from 'lib/tabs/tabRoster/openInOptimizer'
import rosterClasses from 'lib/tabs/tabRoster/RosterTab.module.css'
import {
  CharacterStatus,
  SalvagerController,
  useSalvagerSession,
} from 'lib/tabs/tabSalvager/salvagerController'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { useSalvagerNames } from 'lib/tabs/tabSalvager/useSalvagerNames'
import { HeaderText } from 'lib/ui/HeaderText'
import { MultiSelectPills } from 'lib/ui/MultiSelectPills'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { CharacterId } from 'types/character'

/** How one character counts, and the sets they want. */
export function CharacterPanel({ id, status }: RosterEntry) {
  const { t } = useTranslation('rosterTab', { keyPrefix: 'Characters' })
  const { characterName } = useSalvagerNames()
  const { priorityCharacters } = useSalvagerSession()
  const isOwned = useCharacterStore((s) => s.characters.some((character) => character.id === id))
  const isLowest = getTier(id) === Tier.T5
  const isActive = status === CharacterStatus.USED || status === CharacterStatus.PLANNED

  const choices = [isOwned ? CharacterStatus.USED : CharacterStatus.PLANNED, CharacterStatus.TIER, CharacterStatus.IGNORED]
    // The lowest tier is left out either way
    .filter((choice) => choice !== CharacterStatus.TIER || !isLowest)

  return (
    <aside className={rosterClasses.panel} aria-label={characterName(id)}>
      <section className={classes.stack}>
        <div className={classes.row} style={{ gap: 12 }}>
          <img src={Assets.getCharacterAvatarById(id)} alt='' className={classes.portrait} />
          <h2 className={classes.characterName}>{characterName(id)}</h2>
        </div>
        <SegmentedControl
          aria-label={t(($) => $.StatusLabel, { character: characterName(id) })}
          value={status}
          data={choices.map((choice) => ({
            value: choice,
            label: choice === CharacterStatus.TIER && !isOwned ? t(($) => $.Status.NOT_OWNED) : t(($) => $.Status[choice]),
          }))}
          onChange={(value) => SalvagerController.setStatus(id, value as CharacterStatus)}
        />
        {status === CharacterStatus.IGNORED && isLowest && <div className={classes.hint}>{t(($) => $.LowestTier)}</div>}
        {isActive && (
          <Switch
            checked={priorityCharacters.includes(id)}
            onChange={() => SalvagerController.togglePriority(id)}
            label={t(($) => $.Priority) /* Build first */}
            description={t(($) => $.PriorityHint)}
          />
        )}
        {isOwned && (
          <div className={classes.row}>
            <Button variant='default' onClick={() => openInOptimizer(id)}>{t(($) => $.OpenOptimizer) /* Open in optimizer */}</Button>
          </div>
        )}
      </section>
      {status !== CharacterStatus.IGNORED && <SetsSection id={id} />}
    </aside>
  )
}

function SetsSection({ id }: { id: CharacterId }) {
  const { t } = useTranslation('rosterTab', { keyPrefix: 'Sets' })
  const { setName } = useSalvagerNames()
  const session = useSalvagerSession()
  const scoringVersion = useScoringStore((s) => s.scoringVersion)
  const resolved = useMemo(
    () => resolveSetPreference(id, getScoringMetadata(id), session.setPreferences),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id, session.setPreferences, scoringVersion],
  )

  const relicOptions = useMemo(() => SetsRelicsNames.map((set) => ({ value: set, label: setName(set) })).reverse(), [setName])
  const ornamentOptions = useMemo(() => SetsOrnamentsNames.map((set) => ({ value: set, label: setName(set) })).reverse(), [setName])

  function renderSelect(key: keyof SetPreference, label: string) {
    return (
      <div>
        <HeaderText>{label}</HeaderText>
        <MultiSelectPills
          data={key === 'ornaments' ? ornamentOptions : relicOptions}
          value={resolved.sets[key]}
          onChange={(value) => SalvagerController.setSetPreference(id, { ...resolved.sets, [key]: value })}
          maxDisplayedValues={3}
          maxDropdownHeight={400}
          searchable
          clearable
        />
      </div>
    )
  }

  function renderSpecialist() {
    const { sets } = resolved
    const specialist = getSpecialistSets(id)
    const save = (changes: Partial<SetPreference>) => SalvagerController.setSetPreference(id, { ...sets, ...changes })

    const toggle = (set: SetsRelics | SetsOrnaments, label: string, active: boolean, onClick: () => void) => (
      <Button
        key={label}
        className={classes.specialist}
        variant='default'
        aria-pressed={active}
        leftSection={<img src={Assets.getSetImage(set)} alt='' width={22} height={22} />}
        onClick={onClick}
      >
        {label}
      </Button>
    )

    const toggles = [
      ...specialist.fourPiece.map((set) =>
        toggle(set, setName(set), sets.fourPiece.includes(set), () => save({ fourPiece: toggleValue(sets.fourPiece, set) }))
      ),
      ...specialist.twoPiece.map((set) =>
        toggle(
          set,
          t(($) => $.SpecialistTwoPiece, { set: setName(set) }),
          sets.twoPiece.includes(set),
          () => save({ twoPiece: toggleValue(sets.twoPiece, set) }),
        )
      ),
      ...specialist.ornaments.map((set) =>
        toggle(set, setName(set), sets.ornaments.includes(set), () => save({ ornaments: toggleValue(sets.ornaments, set) }))
      ),
    ]
    if (!toggles.length) return null

    return (
      <div className={classes.stack}>
        <div>
          <HeaderText>{t(($) => $.Specialist) /* Specialist sets */}</HeaderText>
          <div className={classes.hint}>{t(($) => $.SpecialistHint)}</div>
        </div>
        <div className={classes.wrap}>{toggles}</div>
      </div>
    )
  }

  function confirmResetAll() {
    modals.openConfirmModal({
      title: t(($) => $.ResetAllConfirm.Title), /* Reset wanted sets? */
      children: t(($) => $.ResetAllConfirm.Content, { count: customCount }),
      labels: { confirm: t(($) => $.ResetAllConfirm.Confirm), /* Reset */ cancel: t(($) => $.ResetAllConfirm.Cancel) /* Cancel */ },
      centered: true,
      onConfirm: SalvagerController.resetAllSetPreferences,
    })
  }

  const prydwen = getPrydwenBuild(id)
  const customCount = Object.keys(session.setPreferences).length

  return (
    <section className={classes.stack}>
      <div>
        <HeaderText>{t(($) => $.Title) /* Wanted sets */}</HeaderText>
        <div className={classes.hint}>{t(($) => $.Source[resolved.source], { date: prydwen?.updated ?? '' })}.</div>
      </div>
      {renderSelect('fourPiece', t(($) => $.FourPiece))}
      {renderSelect('twoPiece', t(($) => $.TwoPiece))}
      {renderSelect('ornaments', t(($) => $.Ornaments))}
      {renderSpecialist()}
      <div className={classes.row}>
        <Button variant='default' disabled={!session.setPreferences[id]} onClick={() => SalvagerController.resetSetPreference(id)}>
          {t(($) => $.Reset) /* Reset to defaults */}
        </Button>
        <Button variant='default' disabled={!customCount} onClick={confirmResetAll}>{t(($) => $.ResetAll) /* Reset all characters */}</Button>
      </div>
    </section>
  )
}
