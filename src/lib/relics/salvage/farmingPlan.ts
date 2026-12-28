import {
  type MainStats,
  type Parts,
  PartsArray,
  PartsMainStats,
  type Sets,
  Stats,
} from 'lib/constants/constants'
import {
  probabilityOfCorrectSlot,
  probabilityOfCorrectStat,
} from 'lib/relics/estTbp/estTbp'
import {
  CAVERN_PARTS,
  createRandom,
  PLANAR_PARTS,
  type Random,
  rollFinishedSubstats,
} from 'lib/relics/salvage/dropSimulation'
import {
  FARMING_DOMAINS,
  type FarmingDomain,
} from 'lib/relics/salvage/farmingDomains'
import {
  finishedUnits,
  type Loadout,
  mainStatUnits,
  setUnits,
  wantsMainStat,
} from 'lib/relics/salvage/gearValue'
import {
  type CraftSuggestion,
  type FarmingDomainResult,
  type FarmingHelp,
  type FarmingPlan,
  type FarmingStep,
  isActiveGroup,
  type SalvageDemand,
} from 'lib/relics/salvage/salvageTypes'
import { getEffectiveSubstatAccessors } from 'lib/relics/scoring/substatScoring'
import {
  getSetFactor,
  OFF_SET_FACTOR,
} from 'lib/sets/recommendations/setPreferences'
import type { Relic } from 'types/relic'

export const PLAN_DAYS = 7
// 240 Trailblaze Power a day at 40 per run, and 2.1 5★ relics per run
const RUNS_PER_DAY = 6
const RELICS_PER_RUN = 2.1
const DROPS_PER_DAY = Math.round(RUNS_PER_DAY * RELICS_PER_RUN)
const TRIALS = 120
const SAMPLES = 400
const SEED = 20261226
// Smaller gains aren't worth the relic EXP. About 1% of the character's damage
const MIN_GAIN = 5
// Adding another domain to the plan has to be clearly better
const SWITCH_FACTOR = 1.25
const SIMILAR = 0.9
const MIN_HELP_SHARE = 0.1
const MAX_CRAFTS = 3
// No set bonus is worth more units than this
const MAX_SET_GAIN = 64
// Self-modeling resin is worth it for main stats that at most this share of drops have
const CRAFT_CHANCE = 0.1

type Slot = { part: Parts, main: MainStats, chance: number, units: Float64Array[] }
type Drop = { set: string, slot: Slot, sample: number }
// What each character wears in one possible future
type Trial = { units: Partial<Record<Parts, number>>[], loadouts: Loadout[], setValue: number[] }
type Outcome = { gain: number, upgrades: number, byPart: Map<Parts, number>[] }

/**
 * Plays out a week of farming many times, day by day, and always picks the domain that improved the characters the most that day.
 * Drops count at +15, compared with the best relics each character has, worn or not. Upgrades found on one day raise the bar for the next.
 */
export function planFarming(demands: SalvageDemand[], spares: Relic[] = []): FarmingPlan {
  const active = demands.filter((demand) => isActiveGroup(demand.group) && demand.weight > 0)
  if (!active.length) return { steps: [], domains: [], crafts: [] }

  const random = createRandom(SEED)
  const slots = createSlots(active, random)
  const trials = Array.from({ length: TRIALS }, () => createTrial(active))
  const steps: FarmingStep[] = []
  let domains: FarmingDomainResult[] = []

  for (let day = 0; day < PLAN_DAYS; day++) {
    const options = FARMING_DOMAINS.map((domain) => {
      const outcome = emptyOutcome(active)
      // The same luck for every domain and day keeps the comparison fair
      const luck = createRandom(SEED + day)
      for (const trial of trials) farmDay(domain, cloneTrial(trial), active, slots, luck, outcome)
      return { domain, outcome }
    }).sort((a, b) => b.outcome.gain - a.outcome.gain)

    const best = options[0].outcome.gain
    if (day === 0) domains = options.map(({ domain, outcome }) => toDomainResult(domain, outcome, best, active))
    if (best <= 0) break

    const picked = options.filter(({ domain }) => steps.some((step) => step.domainId === domain.id))[0]
    const pick = picked && picked.outcome.gain * SWITCH_FACTOR >= best ? picked : options[0]
    const step = steps.find(({ domainId }) => domainId === pick.domain.id)
    if (step) {
      step.days++
    } else {
      steps.push({
        domainId: pick.domain.id,
        days: 1,
        helps: toHelps(pick.outcome, active),
        alternatives: options.filter((other) => other !== pick && other.outcome.gain >= best * SIMILAR).map(({ domain }) => domain.id),
      })
    }
    const luck = createRandom(SEED + 100 + day)
    for (const trial of trials) farmDay(pick.domain, trial, active, slots, luck, emptyOutcome(active))
  }
  return { steps, domains, crafts: suggestCrafts(active, spares) }
}

/** Drops don't depend on the set, so all domains share the same samples. */
function createSlots(active: SalvageDemand[], random: Random): Slot[] {
  return PartsArray.flatMap((part) =>
    (PartsMainStats[part] as MainStats[]).map((main) => {
      const drops = Array.from({ length: SAMPLES }, () => rollFinishedSubstats(main, random))
      return {
        part,
        main,
        chance: probabilityOfCorrectSlot(part) * probabilityOfCorrectStat(part, main),
        units: active.map(({ meta }) => {
          const { contribution } = getEffectiveSubstatAccessors(meta, main)
          const mainUnits = mainStatUnits({ part, main: { stat: main, value: 0 }, grade: 5 }, meta)
          return Float64Array.from(drops, (lines) => lines.reduce((sum, line) => sum + line.value * contribution(line.stat), mainUnits))
        }),
      }
    })
  )
}

function createTrial(active: SalvageDemand[]): Trial {
  return {
    units: active.map(({ equipped, meta }) =>
      Object.fromEntries((Object.entries(equipped) as [Parts, Relic][]).map(([part, relic]) => [part, finishedUnits(relic, meta)]))
    ),
    loadouts: active.map(({ equipped }) => ({ ...equipped })),
    setValue: active.map(({ equipped, sets }) => setUnits(equipped, sets)),
  }
}

function cloneTrial({ units, loadouts, setValue }: Trial): Trial {
  return { units: units.map((entry) => ({ ...entry })), loadouts: loadouts.map((entry) => ({ ...entry })), setValue: setValue.slice() }
}

function emptyOutcome(active: SalvageDemand[]): Outcome {
  return { gain: 0, upgrades: 0, byPart: active.map(() => new Map()) }
}

function farmDay(domain: FarmingDomain, trial: Trial, active: SalvageDemand[], slots: Slot[], random: Random, outcome: Outcome) {
  const parts: Parts[] = domain.type === 'cavern' ? CAVERN_PARTS : PLANAR_PARTS
  const inDomain = slots.filter((slot) => parts.includes(slot.part))
  const total = inDomain.reduce((sum, slot) => sum + slot.chance, 0)
  for (let i = 0; i < DROPS_PER_DAY; i++) {
    let pick = random() * total
    const slot = inDomain.find((option) => (pick -= option.chance) < 0) ?? inDomain[inDomain.length - 1]
    const set = domain.sets[Math.floor(random() * domain.sets.length)]
    give({ set, slot, sample: Math.floor(random() * SAMPLES) }, trial, active, outcome)
  }
}

/** One relic helps one character: whoever gains the most. */
function give({ set, slot, sample }: Drop, trial: Trial, active: SalvageDemand[], outcome: Outcome) {
  const { part } = slot
  let best = 0
  let winner = -1
  let winnerSets = 0
  for (let i = 0; i < active.length; i++) {
    const { sets, weight } = active[i]
    // Nobody farms a domain for sets they don't want, and counting them would make every domain look alike
    if (getSetFactor({ part, set: set as Relic['set'] }, sets) === OFF_SET_FACTOR) continue
    const value = slot.units[i][sample] - (trial.units[i][part] ?? 0)
    // Cheap check before counting sets
    if (value < -MAX_SET_GAIN) continue
    const setValue = setUnits({ ...trial.loadouts[i], [part]: { set } }, sets)
    const gain = value + setValue - trial.setValue[i]
    if (gain >= MIN_GAIN && gain * weight > best) {
      best = gain * weight
      winner = i
      winnerSets = setValue
    }
  }
  if (winner < 0) return
  trial.units[winner][part] = slot.units[winner][sample]
  trial.loadouts[winner][part] = { set: set as Relic['set'] }
  trial.setValue[winner] = winnerSets
  outcome.gain += best
  outcome.upgrades++
  outcome.byPart[winner].set(part, (outcome.byPart[winner].get(part) ?? 0) + best)
}

function toDomainResult(domain: FarmingDomain, outcome: Outcome, best: number, active: SalvageDemand[]): FarmingDomainResult {
  return {
    domainId: domain.id,
    relativeGain: best > 0 ? outcome.gain / best : 0,
    runsPerUpgrade: outcome.upgrades ? TRIALS * RUNS_PER_DAY / outcome.upgrades : Infinity,
    helps: toHelps(outcome, active),
  }
}

function toHelps({ gain, byPart }: Outcome, active: SalvageDemand[]): FarmingHelp[] {
  return active
    .map(({ characterId }, i) => ({ characterId, total: [...byPart[i].values()].reduce((sum, value) => sum + value, 0), parts: byPart[i] }))
    .filter(({ total }) => total > 0 && total >= gain * MIN_HELP_SHARE)
    .sort((a, b) => b.total - a.total)
    .map(({ characterId, parts }) => ({ characterId, parts: [...parts].sort((a, b) => b[1] - a[1]).map(([part]) => part) }))
}

/**
 * Main stats so rare that crafting them beats waiting for a drop, for slots without one, or with one from an unwanted set or below 5★.
 * Substats of crafted relics are random, so a spare one that only has to be leveled is just as good.
 */
function suggestCrafts(active: SalvageDemand[], spares: Relic[]): CraftSuggestion[] {
  // Resin is scarce, so the best use comes first: empty slots, then what gives a set bonus right away, then the rarest main stat
  const rank = ({ replaces, hasSetBonus, part, main }: CraftSuggestion) => (replaces ? 2 : 0) + (hasSetBonus ? 0 : 1) + probabilityOfCorrectStat(part, main)
  return active
    .slice()
    .sort((a, b) => b.weight - a.weight)
    .flatMap((demand) => PartsArray.flatMap((part) => suggestCraft(demand, part, spares) ?? []))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, MAX_CRAFTS)
}

function suggestCraft(demand: SalvageDemand, part: Parts, spares: Relic[]): CraftSuggestion | null {
  const mains = demand.meta.parts[part] as MainStats[]
  if (!mains?.length) return null
  const isWanted = (relic: Relic) => getSetFactor(relic, demand.sets) !== OFF_SET_FACTOR

  const worn = demand.equipped[part]
  const covered = worn && wantsMainStat(worn, demand.meta) ? worn : null
  if (covered && covered.grade === 5 && isWanted(covered)) return null

  const main = covered ? covered.main.stat : mains[0]
  const chance = mains.reduce((sum, stat) => sum + probabilityOfCorrectStat(part, stat), 0)
  // With several good main stats one of them drops often enough. But nothing else makes up for energy
  const isRare = chance > 0 && chance <= CRAFT_CHANCE + 1e-9
  if (!isRare && covered?.main.stat !== Stats.ERR) return null
  if (spares.some((relic) => relic.part === part && relic.grade === 5 && relic.main.stat === main && isWanted(relic))) return null

  const set = pickCraftSet(demand, part)
  if (!set) return null
  return {
    characterId: demand.characterId,
    set,
    part,
    main,
    replaces: covered ? (covered.grade < 5 ? 'LOW_RARITY' : 'OFF_SET') : undefined,
    hasSetBonus: PartsArray.some((other) => other !== part && demand.equipped[other]?.set === set),
  }
}

/** The wanted set that goes best with the other relics. */
function pickCraftSet({ sets, equipped }: SalvageDemand, part: Parts): Sets | undefined {
  const options: Sets[] = PLANAR_PARTS.includes(part) ? sets.ornaments : [...sets.fourPiece, ...sets.twoPiece]
  const value = (set: Sets) => setUnits({ ...equipped, [part]: { set } }, sets)
  return options.slice().sort((a, b) => value(b) - value(a))[0]
}
