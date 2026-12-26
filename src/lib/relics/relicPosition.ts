import type {
  Parts,
  Sets,
} from 'lib/constants/constants'
import type { Relic } from 'types/relic'

export type RelicPosition = {
  row: number,
  column: number,
  // The filters to set in game before looking for it
  part: Parts,
  set: Sets | null,
}

/** Where a relic is in the game's inventory, sorted by newest. Adds a set filter if it's further down than the row limit. */
export function getRelicPosition(relic: Relic, relics: Relic[], inventoryWidth: number, rowLimit: number): RelicPosition {
  const width = Math.max(1, inventoryWidth)
  const newer = relics.filter((other) => other.part === relic.part && other.ageIndex! > relic.ageIndex!)
  const needsSet = newer.length >= Math.max(1, rowLimit) * width
  const index = needsSet ? newer.filter((other) => other.set === relic.set).length : newer.length

  return { row: Math.floor(index / width) + 1, column: index % width + 1, part: relic.part, set: needsSet ? relic.set : null }
}
