import { getRelicPosition } from 'lib/relics/relicPosition'
import { useRelicStore } from 'lib/stores/relic/relicStore'
import { useRelicLocatorStore } from 'lib/tabs/tabRelics/RelicLocator'
import { useCallback } from 'react'
import type { Relic } from 'types/relic'

/** Where to find a relic in the game's inventory, with the filters to set there. */
export function useRelicPosition() {
  const relics = useRelicStore((s) => s.relics)
  const inventoryWidth = useRelicLocatorStore((s) => s.inventoryWidth)
  const rowLimit = useRelicLocatorStore((s) => s.rowLimit)
  return useCallback((relic: Relic) => getRelicPosition(relic, relics, inventoryWidth, rowLimit), [relics, inventoryWidth, rowLimit])
}
