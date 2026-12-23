import {
  Stats,
} from 'lib/constants/constants'
import { rollCounter } from 'lib/importer/characterConverter'
import { StatCalculator } from 'lib/relics/statCalculator'
import { precisionRound } from 'lib/utils/mathUtils'
import type { ScoringMetadata } from 'types/metadata'
import type { Relic } from 'types/relic'

export function countRelicRolls(relic: Relic, scoringMetadata: ScoringMetadata['stats']) {
  let weightedRolls = 0
  for (const substat of relic.substats) {
    const stat = substat.stat
    if (substat.rolls && substat.rolls.low != null && substat.rolls.mid != null && substat.rolls.high != null) {
      // NO-OP
    } else {
      const rolls = substat.addedRolls! + 1
      const expectedStep = stat === Stats.SPD ? 0.3 : StatCalculator.getMaxedSubstatValue(stat) / 10
      const actualStat = substat.value
      const expectedStat = StatCalculator.getMaxedSubstatValue(stat, 0.8) * rolls
      const diff = Math.max(0, actualStat - expectedStat)
      const roughStep = diff / expectedStep
      const step = precisionRound(roughStep, 0)

      const result = rollCounter(rolls, step)
      substat.rolls = result.rolls
    }

    weightedRolls += scoringMetadata[stat] * flatReduction(stat) * (substat.rolls.high + substat.rolls.mid * 0.9 + substat.rolls.low * 0.8)
  }

  return weightedRolls
}

export function flatReduction(stat: string) {
  return stat === Stats.HP || stat === Stats.DEF || stat === Stats.ATK ? 0.4 : 1
}
