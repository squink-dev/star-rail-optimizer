import {
  ActionIcon,
  Button,
  SegmentedControl,
} from '@mantine/core'
import { modals } from '@mantine/modals'
import {
  IconPlus,
  IconTrash,
} from '@tabler/icons-react'
import {
  getTier,
  type JudgedTier,
  Tier,
} from 'lib/relics/salvage/characterTiers'
import {
  applyStrictness,
  computeBar,
} from 'lib/relics/salvage/evaluateSalvage'
import { groupCharacters } from 'lib/relics/salvage/salvageDemands'
import { DemandGroup } from 'lib/relics/salvage/salvageTypes'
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
import {
  CharacterStatus,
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
  useCallback,
  useMemo,
  useState,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { CharacterId } from 'types/character'

type RosterEntry = { id: CharacterId, status: CharacterStatus, tier?: Tier }

const TIER_ORDER = Object.values(Tier)

/** Everyone who is owned, planned or ignored, with how relics are judged for them. */
function useRoster(): RosterEntry[] {
  const session = useSalvagerSession()
  const characters = useCharacterStore((s) => s.characters)
  return useMemo(() => {
    const groups = groupCharacters({ ...session, options: { ...session.options, considerTopTier: false } }, characters)
    const statusOf = (id: CharacterId) => {
      const group = groups.get(id)?.group
      if (group === DemandGroup.USED) return CharacterStatus.USED
      if (group === DemandGroup.PLANNED) return CharacterStatus.PLANNED
      return group ? CharacterStatus.TIER : CharacterStatus.IGNORED
    }
    const ids = new Set([...characters.map(({ id }) => id), ...session.plannedCharacters, ...session.ignoredCharacters])
    return [...ids]
      .map((id) => ({ id, status: statusOf(id), tier: getTier(id) }))
      .sort((a, b) => TIER_ORDER.indexOf(a.tier ?? Tier.T0) - TIER_ORDER.indexOf(b.tier ?? Tier.T0))
  }, [session, characters])
}

export function CharactersView() {
  const roster = useRoster()
  const [pickedId, setPickedId] = useState<CharacterId | null>(null)
  const selectedId = pickedId ?? roster.find(({ status }) => status === CharacterStatus.USED)?.id ?? roster[0]?.id ?? null

  return (
    <div className={classes.columns}>
      <div className={`${classes.panel} ${classes.roster}`}>
        {[CharacterStatus.USED, CharacterStatus.PLANNED, CharacterStatus.TIER, CharacterStatus.IGNORED].map((status) => (
          <RosterGroup
            key={status}
            status={status}
            entries={roster.filter((entry) => entry.status === status)}
            selectedId={selectedId}
            onSelect={setPickedId}
          />
        ))}
      </div>
      {selectedId && <CharacterPanel id={selectedId} status={roster.find(({ id }) => id === selectedId)?.status ?? CharacterStatus.TIER} />}
    </div>
  )
}

function RosterGroup({ status, entries, selectedId, onSelect }: {
  status: CharacterStatus,
  entries: RosterEntry[],
  selectedId: CharacterId | null,
  onSelect: (id: CharacterId) => void,
}) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Characters' })
  const { characterName } = useSalvagerNames()
  const { usedCharacters, plannedCharacters } = useSalvagerSession()
  const characters = useCharacterStore((s) => s.characters)
  const warpTargets = useWarpCalculatorStore((s) => s.request.targets)
  const planned = status === CharacterStatus.PLANNED

  // There is no point in planning to pull someone who is already here
  const known = useMemo(() => new Set([...characters.map(({ id }) => id), ...plannedCharacters]), [characters, plannedCharacters])
  const canPlan = useCallback(({ id }: { id: CharacterId }) => !known.has(id), [known])
  const warpIds = warpTargets.flatMap((target) =>
    target.kind === WarpTargetKind.WARP && target.characterId && !known.has(target.characterId) ? [target.characterId] : []
  )

  if (!entries.length && !planned) return null
  const isFallback = status === CharacterStatus.USED && !usedCharacters.length

  return (
    <section className={classes.stack}>
      <div>
        <HeaderText>{t(($) => $.Groups[status].Title)}</HeaderText>
        <div className={classes.hint}>{isFallback ? t(($) => $.Fallback) : t(($) => $.Groups[status].Hint)}</div>
      </div>
      <div className={classes.tiles}>
        {entries.map(({ id, tier }) => (
          <button key={id} type='button' className={classes.tile} aria-pressed={id === selectedId} onClick={() => onSelect(id)}>
            <img src={Assets.getCharacterAvatarById(id)} alt='' />
            <span className={classes.tileName}>{characterName(id)}</span>
            {status === CharacterStatus.TIER && <span className={classes.hint}>{tier}</span>}
          </button>
        ))}
        {planned && (
          <CharacterSelect
            value={null}
            onChange={(id) => {
              if (!id) return
              SalvagerController.setStatus(id, CharacterStatus.PLANNED)
              onSelect(id)
            }}
            optionFilter={canPlan}
            renderTrigger={(open) => (
              <button type='button' className={classes.tile} onClick={open}>
                <span className={classes.addIcon}>
                  <IconPlus size={20} />
                </span>
                <span className={classes.tileName}>{t(($) => $.Add) /* Add */}</span>
              </button>
            )}
          />
        )}
      </div>
      {planned && warpIds.length > 0 && (
        <div className={classes.row}>
          <Button variant='default' onClick={() => SalvagerController.planCharacters(warpIds)}>{t(($) => $.CopyWarp) /* Copy from Warps */}</Button>
        </div>
      )}
    </section>
  )
}

function CharacterPanel({ id, status }: { id: CharacterId, status: CharacterStatus }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Characters' })
  const { characterName } = useSalvagerNames()
  const { options } = useSalvagerSession()
  const isOwned = useCharacterStore((s) => s.characters.some((character) => character.id === id))
  const tier = getTier(id) ?? Tier.T0

  function describe(): string {
    if (status === CharacterStatus.USED) {
      return t(($) => $.Needs.USED, {
        min: Math.round(applyStrictness(options.fit.usedMin, options.strictness)),
        max: Math.round(applyStrictness(options.fit.usedMax, options.strictness)),
      })
    }
    if (status === CharacterStatus.IGNORED) return tier === Tier.T5 ? t(($) => $.Needs.LowestTier) : t(($) => $.Needs.IGNORED)
    if (status === CharacterStatus.TIER && tier === Tier.T5) return t(($) => $.Needs.LowestTier)
    const group = isOwned ? DemandGroup.OWNED : DemandGroup.UNOWNED
    const bar = computeBar(
      status === CharacterStatus.PLANNED ? { group: DemandGroup.PLANNED } : { group, tier: tier as JudgedTier },
      undefined,
      options,
    )
    const need = Math.round(bar)
    if (status === CharacterStatus.PLANNED) return t(($) => $.Needs.PLANNED, { need })
    return isOwned ? t(($) => $.Needs.TIER, { need, tier }) : t(($) => $.Needs.UNOWNED, { need, tier })
  }

  const choices = [isOwned ? CharacterStatus.USED : CharacterStatus.PLANNED, CharacterStatus.TIER, CharacterStatus.IGNORED]
    // The lowest tier is left out either way
    .filter((choice) => choice !== CharacterStatus.TIER || tier !== Tier.T5)

  return (
    <div className={`${classes.panel} ${classes.roster}`}>
      <section className={classes.stack}>
        <div className={classes.row} style={{ gap: 12 }}>
          <img src={Assets.getCharacterAvatarById(id)} alt='' className={classes.portrait} />
          <h2 className={classes.characterName}>{characterName(id)}</h2>
        </div>
        <SegmentedControl
          aria-label={t(($) => $.StatusLabel, { character: characterName(id) })}
          value={status}
          data={choices.map((choice) => ({ value: choice, label: t(($) => $.Status[choice]) }))}
          onChange={(value) => SalvagerController.setStatus(id, value as CharacterStatus)}
        />
        <div className={classes.hint}>{describe()}</div>
      </section>
      <SetsSection id={id} />
      {status === CharacterStatus.USED && <TeamsSection id={id} />}
    </div>
  )
}

/** Teams only matter for the build check, so they are part of the character instead of a list of their own. */
function TeamsSection({ id }: { id: CharacterId }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Characters' })
  const { characterName } = useSalvagerNames()
  const { teams } = useSalvagerSession()
  const own = teams.map((team, index) => ({ team, index })).filter(({ team }) => team.includes(id))

  return (
    <section className={classes.stack}>
      <div>
        <HeaderText>{t(($) => $.Teammates) /* Teammates */}</HeaderText>
        <div className={classes.hint}>{t(($) => $.TeammatesHint, { character: characterName(id) })}</div>
      </div>
      {own.map(({ team, index }) => (
        <div key={index} className={classes.row}>
          <div className={classes.teamSlots}>
            {team.map((member, slot) =>
              member !== id && (
                <CharacterSelect
                  key={slot}
                  value={member}
                  onChange={(next) => SalvagerController.setTeamMember(index, slot, next)}
                  optionFilter={(option) => option.id === member || !team.includes(option.id)}
                />
              )
            )}
          </div>
          <ActionIcon variant='subtle' color='gray' aria-label={t(($) => $.RemoveTeam)} onClick={() => SalvagerController.removeTeam(index)}>
            <IconTrash size={16} />
          </ActionIcon>
        </div>
      ))}
      <div className={classes.row}>
        <Button variant='default' onClick={() => SalvagerController.addTeam(id)}>
          {own.length ? t(($) => $.AddAnotherTeam) /* Add another team */ : t(($) => $.AddTeam) /* Choose teammates */}
        </Button>
      </div>
    </section>
  )
}

function SetsSection({ id }: { id: CharacterId }) {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Sets' })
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
        <div className={classes.hint}>{t(($) => $.Source[resolved.source], { date: prydwen?.updated ?? '' })}. {t(($) => $.Factors)}</div>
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
