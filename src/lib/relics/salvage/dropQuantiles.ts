import type { MainStats } from 'lib/constants/constants'
import {
  createRandom,
  rollFinishedSubstats,
  type SubstatLine,
} from 'lib/relics/salvage/dropSimulation'
import { getEffectiveSubstatAccessors } from 'lib/relics/scoring/substatScoring'
import type { ScorerMetadata } from 'lib/relics/scoring/types'

const SAMPLES = 3000
const SEED = 20261226

/**
 * How good finished drops with a main stat turn out for a character.
 * A fixed percentage would be hopeless for some characters and easy for others: the best 10% of drops start anywhere from 34% to 51%.
 */
export class DropQuantiles {
  private drops = new Map<MainStats, SubstatLine[][]>()
  private sorted = new Map<string, Float64Array>()

  /** Weighted substats that only the best `share` (0-1) of drops reach. */
  unitsForBest(share: number, main: MainStats, meta: ScorerMetadata): number {
    const values = this.get(main, meta)
    return values[Math.min(values.length - 1, Math.floor((1 - share) * values.length))]
  }

  /** Share of drops (0-1) that turn out worse. */
  shareBelow(units: number, main: MainStats, meta: ScorerMetadata): number {
    const values = this.get(main, meta)
    let low = 0
    let high = values.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (values[middle] < units) low = middle + 1
      else high = middle
    }
    return low / values.length
  }

  private get(main: MainStats, meta: ScorerMetadata): Float64Array {
    const key = `${meta.greedyHash}|${main}`
    let values = this.sorted.get(key)
    if (!values) {
      const { contribution } = getEffectiveSubstatAccessors(meta, main)
      values = Float64Array.from(this.sample(main), (lines) => lines.reduce((sum, line) => sum + line.value * contribution(line.stat), 0)).sort()
      this.sorted.set(key, values)
    }
    return values
  }

  private sample(main: MainStats): SubstatLine[][] {
    let lines = this.drops.get(main)
    if (!lines) {
      const random = createRandom(SEED)
      lines = Array.from({ length: SAMPLES }, () => rollFinishedSubstats(main, random))
      this.drops.set(main, lines)
    }
    return lines
  }
}
