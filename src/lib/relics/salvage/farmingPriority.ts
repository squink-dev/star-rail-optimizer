import {
  Constants,
  type MainStats,
  Parts,
  PartsMainStats,
  type SubStats,
  SubStatValues,
} from 'lib/constants/constants'
import {
  probabilityOfCorrectSlot,
  probabilityOfCorrectStat,
  substatLineWeight,
} from 'lib/relics/estTbp/estTbp'
import {
  averageFit,
  IdealScores,
  MIN_LEVEL_TARGET,
} from 'lib/relics/salvage/evaluateSalvage'
import { FARMING_DOMAINS } from 'lib/relics/salvage/farmingDomains'
import {
  DemandGroup,
  type FarmingBeneficiary,
  type FarmingResult,
  type SalvageDemand,
} from 'lib/relics/salvage/salvageTypes'
import {
  getSetFactor,
  OFF_SET_FACTOR,
} from 'lib/relics/salvage/setPreferences'
import { GRADE_CONFIG } from 'lib/relics/scoring/scoringConstants'
import {
  getEffectiveSubstatAccessors,
  hasMainStat,
} from 'lib/relics/scoring/substatScoring'
import type { ScorerMetadata } from 'lib/relics/scoring/types'
import type { CharacterId } from 'types/character'

export const POWER_PER_RUN = 40
// Same average the optimizer already uses for its farming estimates
const RELICS_PER_RUN = 2.1
const UPGRADE_POINTS = 5
const SAMPLES = 1500
const FOUR_LINE_CHANCE = 0.2
const SEED = 20261223

const CAVERN_PARTS = [Parts.Head, Parts.Hands, Parts.Body, Parts.Feet]
const PLANAR_PARTS = [Parts.PlanarSphere, Parts.LinkRope]

type Drop = { stat: SubStats, value: number }[]

function createRandom(seed: number): () => number {
  // mulberry32
  let state = seed
  return () => {
    state = (state + 0x6D2B79F5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Fully leveled 5★ relics with a given main stat, using the game's substat weights. */
function sampleDrops(main: MainStats, random: () => number): Drop[] {
  const rollValue = (stat: SubStats) => {
    const { low, mid, high } = SubStatValues[stat][5]
    return [low, mid, high][Math.floor(random() * 3)]
  }

  return Array.from({ length: SAMPLES }, () => {
    const pool = Constants.SubStats.filter((stat) => (stat as string) !== main)
    const drop: Drop = []
    while (drop.length < 4) {
      let pick = random() * pool.reduce((sum, stat) => sum + substatLineWeight(stat), 0)
      let index = 0
      while (index < pool.length - 1 && (pick -= substatLineWeight(pool[index])) >= 0) index++
      const [stat] = pool.splice(index, 1)
      drop.push({ stat, value: rollValue(stat) })
    }
    const upgrades = random() < FOUR_LINE_CHANCE ? 5 : 4
    for (let i = 0; i < upgrades; i++) {
      const line = drop[Math.floor(random() * 4)]
      line.value += rollValue(line.stat)
    }
    return drop
  })
}

function scoreDrops(drops: Drop[], part: Parts, main: MainStats, meta: ScorerMetadata, idealScore: number): Float64Array {
  const scores = new Float64Array(drops.length)
  if (!Number.isFinite(idealScore)) return scores
  const { contribution } = getEffectiveSubstatAccessors(meta, main)
  let deduction = 0
  if (hasMainStat(part)) {
    const weight = (meta.parts[part] as MainStats[]).includes(main) ? 1 : (meta.stats[main] ?? 0)
    deduction = (weight - 1) * GRADE_CONFIG[5].maxMainstat
  }
  for (let i = 0; i < drops.length; i++) {
    let raw = deduction
    for (const line of drops[i]) raw += line.value * contribution(line.stat)
    scores[i] = Math.max(0, raw * 100 / idealScore)
  }
  return scores
}

/** Ranks every relic domain by how much an average run improves the characters on the player's teams. */
export function computeFarmingPriority(demands: SalvageDemand[]): FarmingResult[] {
  const used = demands.filter((demand) => demand.group === DemandGroup.USED)
  if (!used.length) return []

  const random = createRandom(SEED)
  const ideals = new IdealScores()

  const equippedFits = used.map((demand) =>
    Object.fromEntries(
      Object.values(Parts).map((part) => {
        const relic = demand.equipped[part]
        return [part, relic ? averageFit(relic, demand, ideals) : 0]
      }),
    ) as Record<Parts, number>
  )

  // Drops and their scores don't depend on the set, so every domain shares them
  const slots = Object.values(Parts).flatMap((part) =>
    (PartsMainStats[part] as MainStats[]).map((main) => {
      const drops = sampleDrops(main, random)
      return {
        part,
        probability: probabilityOfCorrectSlot(part) * probabilityOfCorrectStat(part, main),
        scores: used.map((demand) => scoreDrops(drops, part, main, demand.meta, ideals.get({ part, main: { stat: main, value: 0 } }, demand.meta))),
      }
    })
  )

  return FARMING_DOMAINS.map((domain): FarmingResult => {
    const parts: Parts[] = domain.type === 'cavern' ? CAVERN_PARTS : PLANAR_PARTS
    const gains = used.map(() => ({} as Partial<Record<Parts, number>>))
    let gainPerDrop = 0
    let upgradeChance = 0

    for (const set of domain.sets) {
      for (const slot of slots) {
        if (!parts.includes(slot.part)) continue
        const weight = slot.probability / domain.sets.length / SAMPLES
        const factors = used.map((demand) => getSetFactor({ part: slot.part, set }, demand.sets))

        for (let i = 0; i < SAMPLES; i++) {
          // One relic helps one character: whoever gains the most
          let best = 0
          let bestIndex = -1
          for (let c = 0; c < used.length; c++) {
            // Nobody farms a domain for off-set drops, and counting them would make every domain look alike
            if (factors[c] === OFF_SET_FACTOR) continue
            const fit = slot.scores[c][i] * factors[c]
            const gain = fit - equippedFits[c][slot.part]
            if (fit >= MIN_LEVEL_TARGET && gain > best) {
              best = gain
              bestIndex = c
            }
          }
          if (best < UPGRADE_POINTS) continue
          upgradeChance += weight
          gainPerDrop += weight * best
          gains[bestIndex][slot.part] = (gains[bestIndex][slot.part] ?? 0) + weight * best
        }
      }
    }

    return {
      domainId: domain.id,
      gainPerRun: gainPerDrop * RELICS_PER_RUN,
      runsPerUpgrade: upgradeChance > 0 ? 1 / (upgradeChance * RELICS_PER_RUN) : Infinity,
      beneficiaries: toBeneficiaries(used.map((demand) => demand.characterId), gains, gainPerDrop),
    }
  }).sort((a, b) => b.gainPerRun - a.gainPerRun)
}

function toBeneficiaries(ids: CharacterId[], gains: Partial<Record<Parts, number>>[], total: number): FarmingBeneficiary[] {
  return ids
    .map((characterId, i) => {
      const byPart = (Object.entries(gains[i]) as [Parts, number][]).sort((a, b) => b[1] - a[1])
      const sum = byPart.reduce((acc, [, gain]) => acc + gain, 0)
      return { characterId, share: total > 0 ? sum / total : 0, parts: byPart.map(([part]) => part) }
    })
    .filter((entry) => entry.share > 0)
    .sort((a, b) => b.share - a.share)
}
