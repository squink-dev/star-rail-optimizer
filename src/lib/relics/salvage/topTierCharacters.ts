import type { CharacterId } from 'types/character'

export const TOP_TIER_UPDATED = '2026-12-23'
// Higher than for owned characters, because there are many of these and the player may never get them
export const TOP_TIER_BAR = 65

/**
 * Characters that Prydwen's tier list puts in T0 for at least one of Memory of Chaos, Pure Fiction and Apocalyptic Shadow.
 * Read by hand, so update the list and the date together.
 * Source: https://www.prydwen.gg/star-rail/tier-list
 */
export const TOP_TIER_CHARACTERS: CharacterId[] = [
  '1217b1', // Huohuo
  '1308', // Acheron
  '1403', // Tribbie
  '1409', // Hyacine
  '1413', // Evernight
  '1414', // Dan Heng • Permansor Terrae
  '1501', // Sparxie
  '1502', // Yao Guang
  '1503', // Pearl
  '1504', // Ashveil
  '1505', // Evanescia
  '1506', // Silver Wolf LV.999
  '1507', // Mortenax Blade
  '1510', // Himeko • Nova
  '1511', // Aha
  '1512', // Robin • Summeretto
  '1513', // Aventurine • Waveflair
  '8010', // Trailblazer (Elation)
]
