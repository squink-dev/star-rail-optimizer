import {
  type SalvageResult,
  SalvageVerdict,
} from 'lib/relics/salvage/salvageTypes'
import type { Relic } from 'types/relic'

type Entry = Relic & { result: SalvageResult }

/**
 * The relics to salvage, oldest first. The game lists the newest first, so removing an old one never moves the ones still to do.
 * With a goal, only the weakest are picked.
 */
export function getSalvageChecklist<T extends Entry>(entries: T[], goal: number | null): T[] {
  const suggested = entries.filter(({ result }) => result.verdict === SalvageVerdict.SALVAGE)
  const picked = goal == null ? suggested : suggested.sort((a, b) => a.grade - b.grade || margin(a) - margin(b)).slice(0, goal)
  return picked.sort((a, b) => (a.ageIndex ?? 0) - (b.ageIndex ?? 0))
}

/** How close it comes to being good enough for someone. */
function margin({ result }: Entry): number {
  return Math.max(-Infinity, ...result.fits.map((fit) => fit.betterThan + fit.chance))
}
