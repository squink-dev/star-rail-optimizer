import {
  ActionIcon,
  Button,
  Pill,
} from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import { PRYDWEN_SETS } from 'lib/relics/salvage/prydwenSets'
import { groupCharacters } from 'lib/relics/salvage/salvageDemands'
import {
  DemandGroup,
  type SetPreference,
} from 'lib/relics/salvage/salvageTypes'
import { resolveSetPreference } from 'lib/relics/salvage/setPreferences'
import {
  SetsOrnamentsNames,
  SetsRelicsNames,
} from 'lib/sets/setConfigRegistry'
import { useGlobalStore } from 'lib/stores/app/appStore'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import {
  getScoringMetadata,
  useScoringStore,
} from 'lib/stores/scoring/scoringStore'
import {
  SalvagerController,
  useSalvagerSession,
} from 'lib/tabs/tabSalvager/salvagerController'
import classes from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { useSalvagerNames } from 'lib/tabs/tabSalvager/useSalvagerNames'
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
        <TeamsPanel />
        <CharacterListPanel list='plannedCharacters' />
        <CharacterListPanel list='ignoredCharacters' />
      </div>
      <SetsPanel />
    </div>
  )
}

function TeamsPanel() {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Teams' })
  const { characterName } = useSalvagerNames()
  const session = useSalvagerSession()
  const characters = useCharacterStore((s) => s.characters)
  const hasSavedTeams = useGlobalStore((s) => s.savedSession.teamShowcaseSavedTeams.length > 0)

  const usingFallback = !session.teams.some((team) => team.some(Boolean))
  const fallback = useMemo(() =>
    usingFallback
      ? [...groupCharacters(session, characters)].filter(([, group]) => group === DemandGroup.USED).map(([id]) => characterName(id))
      : [], [usingFallback, session, characters, characterName])

  return (
    <div className={`${classes.panel} ${classes.stack}`}>
      <HeaderText>{t(($) => $.Title) /* Your teams */}</HeaderText>
      {fallback.length > 0 && <div className={classes.hint}>{t(($) => $.Fallback, { names: fallback.join(', ') })}</div>}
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

function CharacterListPanel({ list }: { list: 'plannedCharacters' | 'ignoredCharacters' }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Teams' })
  const { characterName } = useSalvagerNames()
  const ids = useSalvagerSession()[list]
  const planned = list === 'plannedCharacters'

  return (
    <div className={`${classes.panel} ${classes.stack}`}>
      <HeaderText>{planned ? t(($) => $.Planned) : t(($) => $.Ignored)}</HeaderText>
      <div className={classes.hint}>{planned ? t(($) => $.PlannedHint) : t(($) => $.IgnoredHint)}</div>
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
      />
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

  const id = pickedId ?? session.teams.flat().find(Boolean) ?? characters[0]?.id ?? null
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

  const prydwen = id ? PRYDWEN_SETS[id] ?? PRYDWEN_SETS[id.slice(0, 4) as CharacterId] : undefined

  return (
    <div className={`${classes.panel} ${classes.stack}`}>
      <HeaderText>{t(($) => $.Title) /* Wanted sets */}</HeaderText>
      <CharacterSelect value={id} onChange={setPickedId} clearable={false} />
      {resolved && (
        <>
          <div className={classes.row}>
            <span className={classes.hint}>{t(($) => $.Source[resolved.source], { date: prydwen?.updated ?? '' })}</span>
            {id && session.setPreferences[id] && (
              <Button size='compact-xs' variant='default' onClick={() => SalvagerController.resetSetPreference(id)}>{t(($) => $.Reset)}</Button>
            )}
          </div>
          {renderSelect('fourPiece', t(($) => $.FourPiece))}
          {renderSelect('twoPiece', t(($) => $.TwoPiece))}
          {renderSelect('ornaments', t(($) => $.Ornaments))}
          <div className={classes.hint}>{t(($) => $.Factors)}</div>
        </>
      )}
    </div>
  )
}
