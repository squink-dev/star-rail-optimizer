import {
  ActionIcon,
  Button,
  Pill,
} from '@mantine/core'
import { modals } from '@mantine/modals'
import { IconTrash } from '@tabler/icons-react'
import { getUsedCharacters } from 'lib/relics/salvage/salvageDemands'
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
import { useGlobalStore } from 'lib/stores/app/appStore'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import {
  getScoringMetadata,
  useScoringStore,
} from 'lib/stores/scoring/scoringStore'
import {
  type CharacterList,
  SalvagerController,
  useSalvagerSession,
} from 'lib/tabs/tabSalvager/salvagerController'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { useSalvagerNames } from 'lib/tabs/tabSalvager/useSalvagerNames'
import { useWarpCalculatorStore } from 'lib/tabs/tabWarp/useWarpCalculatorStore'
import { WarpTargetKind } from 'lib/tabs/tabWarp/warpCalculatorTypes'
import { HeaderText } from 'lib/ui/HeaderText'
import { MultiSelectPills } from 'lib/ui/MultiSelectPills'
import { CharacterSelect } from 'lib/ui/selectors/CharacterSelect'
import {
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { CharacterId } from 'types/character'

export function TeamsView() {
  return (
    <div className={classes.columns}>
      <div className={classes.stack}>
        <CharacterListPanel list='usedCharacters' />
        <CharacterListPanel list='plannedCharacters' />
        <CharacterListPanel list='ignoredCharacters' />
        <TeamsPanel />
      </div>
      <SetsPanel />
    </div>
  )
}

function TeamsPanel() {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Teams' })
  const session = useSalvagerSession()
  const hasSavedTeams = useGlobalStore((s) => s.savedSession.teamShowcaseSavedTeams.length > 0)

  return (
    <div className={`${classes.panel} ${classes.stack}`}>
      <HeaderText>{t(($) => $.Title) /* Teams (optional) */}</HeaderText>
      <div className={classes.hint}>{t(($) => $.TitleHint)}</div>
      {session.teams.map((team, teamIndex) => (
        <div key={teamIndex} className={classes.row}>
          <div className={classes.teamSlots}>
            {team.map((id, slot) => (
              <CharacterSelect
                key={slot}
                value={id}
                onChange={(next) => SalvagerController.setTeamMember(teamIndex, slot, next)}
                showIcon={false}
              />
            ))}
          </div>
          <ActionIcon variant='subtle' color='gray' aria-label={t(($) => $.Remove)} onClick={() => SalvagerController.removeTeam(teamIndex)}>
            <IconTrash size={16} />
          </ActionIcon>
        </div>
      ))}
      <div className={classes.row}>
        <Button variant='default' onClick={SalvagerController.addTeam}>{t(($) => $.Add) /* Add team */}</Button>
        {hasSavedTeams && <Button variant='default' onClick={SalvagerController.copySavedTeams}>{t(($) => $.CopySaved)}</Button>}
      </div>
    </div>
  )
}

function CharacterListPanel({ list }: { list: CharacterList }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Teams' })
  const { characterName } = useSalvagerNames()
  const session = useSalvagerSession()
  const ids = session[list]
  const planned = list === 'plannedCharacters'
  const characters = useCharacterStore((s) => s.characters)
  const fallback = list === 'usedCharacters' && !ids.length ? getUsedCharacters(session, characters) : []
  // Characters in use have to be owned, and there is no point in planning to pull one again
  const optionFilter = useMemo(() => {
    const owned = new Set(characters.map((character) => character.id))
    return ({ id }: { id: CharacterId }) => !ids.includes(id) && (list === 'ignoredCharacters' || owned.has(id) === (list === 'usedCharacters'))
  }, [characters, ids, list])
  const warpTargets = useWarpCalculatorStore((s) => s.request.targets)

  const warpIds = useMemo(() => {
    const known = new Set([...characters.map((character) => character.id), ...ids])
    return warpTargets.flatMap((target) =>
      target.kind === WarpTargetKind.WARP && target.characterId && !known.has(target.characterId) ? [target.characterId] : []
    )
  }, [characters, ids, warpTargets])

  return (
    <div className={`${classes.panel} ${classes.stack}`}>
      <HeaderText>{t(($) => $.Lists[list].Title)}</HeaderText>
      <div className={classes.hint}>{t(($) => $.Lists[list].Hint)}</div>
      {fallback.length > 0 && <div className={classes.hint}>{t(($) => $.Fallback, { names: fallback.map(characterName).join(', ') })}</div>}
      {ids.length > 0 && (
        <div className={classes.wrap}>
          {ids.map((id) => (
            <Pill
              key={id}
              size='md'
              withRemoveButton
              removeButtonProps={{ 'aria-label': t(($) => $.RemoveCharacter, { character: characterName(id) }) }}
              onRemove={() => SalvagerController.removeCharacter(list, id)}
            >
              {characterName(id)}
            </Pill>
          ))}
        </div>
      )}
      <CharacterSelect
        value={null}
        onChange={(id) => id && SalvagerController.addCharacter(list, id)}
        label={t(($) => $.AddCharacter)}
        selectStyle={{ width: 220 }}
        clearable={false}
        optionFilter={optionFilter}
      />
      {planned && warpIds.length > 0 && (
        <div className={classes.row}>
          <Button variant='default' onClick={() => SalvagerController.planCharacters(warpIds)}>{t(($) => $.CopyWarp) /* Copy from Warps */}</Button>
        </div>
      )}
    </div>
  )
}

function SetsPanel() {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Sets' })
  const { setName } = useSalvagerNames()
  const session = useSalvagerSession()
  const characters = useCharacterStore((s) => s.characters)
  const scoringVersion = useScoringStore((s) => s.scoringVersion)
  const [pickedId, setPickedId] = useState<CharacterId | null>(null)

  const id = pickedId ?? getUsedCharacters(session, characters)[0] ?? characters[0]?.id ?? null
  const resolved = useMemo(
    () => id ? resolveSetPreference(id, getScoringMetadata(id), session.setPreferences) : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id, session.setPreferences, scoringVersion],
  )

  const relicOptions = useMemo(() => SetsRelicsNames.map((set) => ({ value: set, label: setName(set) })).reverse(), [setName])
  const ornamentOptions = useMemo(() => SetsOrnamentsNames.map((set) => ({ value: set, label: setName(set) })).reverse(), [setName])

  function renderSelect(key: keyof SetPreference, label: string) {
    if (!id || !resolved) return null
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
    if (!id || !resolved) return null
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

  const prydwen = id ? getPrydwenBuild(id) : undefined
  const customCount = Object.keys(session.setPreferences).length

  return (
    <div className={`${classes.panel} ${classes.stack}`}>
      <HeaderText>{t(($) => $.Title) /* Wanted sets */}</HeaderText>
      <CharacterSelect value={id} onChange={setPickedId} clearable={false} />
      {resolved && (
        <>
          <div className={classes.row}>
            <Button variant='default' disabled={!id || !session.setPreferences[id]} onClick={() => id && SalvagerController.resetSetPreference(id)}>
              {t(($) => $.Reset) /* Reset to defaults */}
            </Button>
            <Button variant='default' disabled={!customCount} onClick={confirmResetAll}>{t(($) => $.ResetAll) /* Reset all characters */}</Button>
          </div>
          <div className={classes.hint}>{t(($) => $.Source[resolved.source], { date: prydwen?.updated ?? '' })}</div>
          {renderSelect('fourPiece', t(($) => $.FourPiece))}
          {renderSelect('twoPiece', t(($) => $.TwoPiece))}
          {renderSelect('ornaments', t(($) => $.Ornaments))}
          {renderSpecialist()}
          <div className={classes.hint}>{t(($) => $.Factors)}</div>
        </>
      )}
    </div>
  )
}
