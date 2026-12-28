import {
  type StatsValues,
  SubStatValues,
} from 'lib/constants/constants'
import { BasicStatToKey } from 'lib/optimization/basicStatsArray'
import { calculateRelicMainStatValue } from 'lib/relics/relicUtils'
import type { BuildRelic } from 'lib/relics/salvage/buildCheck'
import {
  GRADE_CONFIG,
  type ValidGrade,
} from 'lib/relics/scoring/scoringConstants'
import { precisionRound } from 'lib/utils/mathUtils'
import { isFlat } from 'lib/utils/statUtils'
import type { Relic } from 'types/relic'

/** The stats of a relic for the damage model, at three stages. */
export type RelicStages = {
  now: BuildRelic,
  // With its main stat at max level
  maxed: BuildRelic,
  // The same, plus the average of the rolls it still gets
  finished: BuildRelic,
}

export function toStages(relic: Relic): RelicStages {
  const { maxEnhance } = GRADE_CONFIG[relic.grade as ValidGrade] ?? GRADE_CONFIG[5]
  const upgrades = Math.max(0, Math.ceil((maxEnhance - relic.enhance) / 3) - (4 - relic.substats.length))
  const averageRolls = relic.substats.map((substat) => ({
    ...substat,
    value: substat.value + SubStatValues[substat.stat][relic.grade as ValidGrade].mid * upgrades / relic.substats.length,
  }))
  return {
    now: toBuildRelic(relic),
    maxed: toBuildRelic(relic, maxEnhance),
    finished: toBuildRelic({ ...relic, substats: averageRolls }, maxEnhance),
  }
}

/** Free of stores, so it also runs in a worker. */
export function toBuildRelic(relic: Pick<Relic, 'id' | 'part' | 'set' | 'grade' | 'enhance' | 'main' | 'substats'>, level: number = relic.enhance): BuildRelic {
  const stat = relic.main.stat
  const mainValue = calculateRelicMainStatValue(stat, relic.grade, level) / (isFlat(stat) ? 1 : 100)
  const condensedStats = relic.substats.map(({ stat: substat, value }): [number, number] => [
    BasicStatToKey[substat],
    precisionRound(isFlat(substat) ? value : value / 100),
  ])
  condensedStats.push([BasicStatToKey[stat as StatsValues], mainValue])
  return { id: relic.id, part: relic.part, set: relic.set, condensedStats, atRisk: false }
}
