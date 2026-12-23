import type { SetPreference } from 'lib/sets/recommendations/setPreferences'
import type { SetsRelics } from 'lib/sets/setConfigRegistry'
import {
  type SetFilters,
  type TwoPieceCombo,
  TwoPieceSlotType,
} from 'lib/stores/optimizerForm/setFilterTypes'

/** Every pairing of the recommended 2-piece sets. A single set pairs with anything. */
export function toTwoPieceCombos(sets: SetsRelics[]): TwoPieceCombo[] {
  if (sets.length === 1) {
    return [{ a: { type: TwoPieceSlotType.Set, value: sets[0] }, b: { type: TwoPieceSlotType.Any } }]
  }
  return sets.flatMap((a, i) =>
    sets.slice(i + 1).map((b): TwoPieceCombo => ({
      a: { type: TwoPieceSlotType.Set, value: a },
      b: { type: TwoPieceSlotType.Set, value: b },
    }))
  )
}

/** The preset itself: the 4-piece sets and ornaments, or the 2-piece mix for characters without a 4-piece. */
export function toRecommendedSetFilters(sets: SetPreference): SetFilters {
  return {
    fourPiece: [...sets.fourPiece],
    twoPieceCombos: sets.fourPiece.length ? [] : toTwoPieceCombos(sets.twoPiece),
    ornaments: [...sets.ornaments],
  }
}

export function toggleValue<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value]
}
