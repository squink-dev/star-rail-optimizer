import {
  DemandGroup,
  type LevelAdvice,
  LevelKind,
  SalvageReason,
  type SalvageResult,
  type StopPoint,
} from 'lib/relics/salvage/salvageTypes'
import { useRelicStore } from 'lib/stores/relic/relicStore'
import { useSalvagerNames } from 'lib/tabs/tabSalvager/useSalvagerNames'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

export const toPercent = (share: number) => Math.round(share * 100)

/** The advice in plain words. */
export function useReasons() {
  const { t } = useTranslation('salvagerTab', { keyPrefix: 'Reason' })
  const { t: tLevel } = useTranslation('salvagerTab', { keyPrefix: 'Level' })
  const { characterName, statNames } = useSalvagerNames()

  const describeLevelReason = useCallback((advice: LevelAdvice): string => {
    const character = characterName(advice.characterId)
    const chance = toPercent(advice.chance)
    switch (advice.kind) {
      case LevelKind.OPEN_SLOT:
        return tLevel(($) => $.OPEN_SLOT, { character })
      case LevelKind.UPGRADE:
        return chance >= 100
          ? tLevel(($) => $.SURE, { character, gain: Math.max(1, toPercent(advice.gain ?? 0)) })
          : tLevel(($) => $.UPGRADE, { character, chance })
      case LevelKind.MAIN_STAT:
        return tLevel(($) => $.MAIN_STAT, { character })
      case LevelKind.WORN: {
        const wearer = useRelicStore.getState().relicsById[advice.relicId]?.equippedBy
        return wearer === advice.characterId ? tLevel(($) => $.WORN, { character }) : tLevel(($) => $.SHOULD_WEAR, { character })
      }
      case LevelKind.TEST:
        return tLevel(($) => $.TEST, { character, chance })
    }
  }, [tLevel, characterName])

  const describeStop = useCallback((stop: StopPoint): string => {
    const { level } = stop
    if (stop.type === 'reveal') {
      return stop.goodStats.length ? tLevel(($) => $.CheckReveal, { level, stats: statNames(stop.goodStats) }) : tLevel(($) => $.CheckRevealNone, { level })
    }
    const stats = statNames(stop.goodStats)
    return stop.minGoodRolls === 0
      ? tLevel(($) => $.CheckAny, { level, stats })
      : tLevel(($) => $.CheckRolls, { level, hits: stop.minGoodRolls, count: stop.rollsDone, stats })
  }, [tLevel, statNames])

  const describeReason = useCallback((result: SalvageResult): string => {
    if (result.advice) return describeLevelReason(result.advice)
    const { reason, characterId } = result
    const character = characterId ? characterName(characterId) : null

    // These read differently without a character
    if (!character) {
      if (reason === SalvageReason.WEAK) return t(($) => $.WEAK_ALL)
      if (reason === SalvageReason.LAST_MAIN_STAT) return t(($) => $.LAST_MAIN_STAT_ALL)
      return t(($) => $[reason as SimpleReason])
    }
    if (reason === SalvageReason.BUILD) return t(($) => $.BUILD, { character, gain: Math.max(1, toPercent(result.buildGain ?? 0)) })
    const group = result.fits.find((fit) => fit.characterId === characterId)?.group
    if (reason === SalvageReason.WEAK && group === DemandGroup.USED) return t(($) => $.WEAK_USED, { character })
    return t(($) => $[reason as CharacterReason], { character: group === DemandGroup.UNOWNED ? t(($) => $.NotOwned, { character }) : character })
  }, [t, characterName, describeLevelReason])

  return { describeReason, describeLevelReason, describeStop }
}

type SimpleReason = 'EXCEPTIONAL' | 'MANUAL' | 'SAVED_BUILD' | 'LOCKED' | 'NEW_SET' | 'LOW_RARITY' | 'NO_CHARACTERS'
type CharacterReason = 'LOADOUT' | 'RESERVED' | 'GOOD' | 'PROMISING' | 'BACKUP' | 'LAST_MAIN_STAT' | 'CLOSE' | 'WEAK' | 'SPARE' | 'LIMIT' | SimpleReason
