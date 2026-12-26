import { Button } from '@mantine/core'
import {
  IconPlus,
  IconStarFilled,
} from '@tabler/icons-react'
import {
  getTier,
  Tier,
} from 'lib/relics/salvage/characterTiers'
import { groupCharacters } from 'lib/relics/salvage/salvageDemands'
import { DemandGroup } from 'lib/relics/salvage/salvageTypes'
import { Assets } from 'lib/rendering/assets'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import { PickCharactersButton } from 'lib/tabs/tabRoster/PickCharacters'
import classes from 'lib/tabs/tabRoster/RosterTab.module.css'
import {
  CharacterStatus,
  SalvagerController,
  useSalvagerSession,
} from 'lib/tabs/tabSalvager/salvagerController'
import tileClasses from 'lib/tabs/tabSalvager/SalvagerTab.module.css'
import { useSalvagerNames } from 'lib/tabs/tabSalvager/useSalvagerNames'
import { useWarpCalculatorStore } from 'lib/tabs/tabWarp/useWarpCalculatorStore'
import { WarpTargetKind } from 'lib/tabs/tabWarp/warpCalculatorTypes'
import { CharacterSelect } from 'lib/ui/selectors/CharacterSelect'
import {
  useCallback,
  useMemo,
} from 'react'
import { useTranslation } from 'react-i18next'
import type { CharacterId } from 'types/character'

export type RosterEntry = { id: CharacterId, status: CharacterStatus, tier?: Tier }

const TIER_ORDER = Object.values(Tier)
const STATUS_ORDER = [CharacterStatus.USED, CharacterStatus.PLANNED, CharacterStatus.TIER, CharacterStatus.IGNORED]

/** Everyone who is owned, planned or ignored, with how relics are judged for them. */
export function useRoster(): RosterEntry[] {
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

export function CharactersSection({ roster, selectedId, onSelect }: {
  roster: RosterEntry[],
  selectedId: CharacterId | null,
  onSelect: (id: CharacterId) => void,
}) {
  return STATUS_ORDER.map((status) => (
    <RosterGroup
      key={status}
      status={status}
      entries={roster.filter((entry) => entry.status === status)}
      selectedId={selectedId}
      onSelect={onSelect}
    />
  ))
}

function RosterGroup({ status, entries, selectedId, onSelect }: {
  status: CharacterStatus,
  entries: RosterEntry[],
  selectedId: CharacterId | null,
  onSelect: (id: CharacterId) => void,
}) {
  const { t } = useTranslation('rosterTab', { keyPrefix: 'Characters' })
  const { characterName } = useSalvagerNames()
  const { usedCharacters, plannedCharacters, priorityCharacters } = useSalvagerSession()
  const characters = useCharacterStore((s) => s.characters)
  const warpTargets = useWarpCalculatorStore((s) => s.request.targets)
  const planned = status === CharacterStatus.PLANNED
  const used = status === CharacterStatus.USED

  // There is no point in planning to pull someone who is already here
  const known = useMemo(() => new Set([...characters.map(({ id }) => id), ...plannedCharacters]), [characters, plannedCharacters])
  const canPlan = useCallback(({ id }: { id: CharacterId }) => !known.has(id), [known])
  const warpIds = warpTargets.flatMap((target) =>
    target.kind === WarpTargetKind.WARP && target.characterId && !known.has(target.characterId) ? [target.characterId] : []
  )

  if (!entries.length && !planned && !used) return null
  const isFallback = used && !usedCharacters.length

  return (
    <section className={classes.section}>
      <div className={classes.headingRow}>
        <div>
          <h2 className={classes.heading}>{t(($) => $.Groups[status].Title)}</h2>
          <div className={classes.hint}>{isFallback ? t(($) => $.Fallback) : t(($) => $.Groups[status].Hint)}</div>
        </div>
        {used && <PickCharactersButton primary={isFallback} />}
        {planned && warpIds.length > 0 && (
          <Button variant='default' onClick={() => SalvagerController.planCharacters(warpIds)}>{t(($) => $.CopyWarp) /* Copy from Warps */}</Button>
        )}
      </div>
      <div className={tileClasses.tiles}>
        {entries.map(({ id, tier }) => (
          <button
            key={id}
            type='button'
            className={tileClasses.tile}
            style={{ position: 'relative' }}
            aria-pressed={id === selectedId}
            onClick={() => onSelect(id)}
          >
            <img src={Assets.getCharacterAvatarById(id)} alt='' />
            {priorityCharacters.includes(id) && <IconStarFilled size={14} className={classes.star} aria-label={t(($) => $.Priority)} />}
            <span className={tileClasses.tileName}>{characterName(id)}</span>
            {status === CharacterStatus.TIER && <span className={tileClasses.hint}>{tier}</span>}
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
              <button type='button' className={tileClasses.tile} onClick={open}>
                <span className={tileClasses.addIcon}>
                  <IconPlus size={20} />
                </span>
                <span className={tileClasses.tileName}>{t(($) => $.Add) /* Add */}</span>
              </button>
            )}
          />
        )}
      </div>
    </section>
  )
}
