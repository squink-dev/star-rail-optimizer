// @vitest-environment jsdom
import { Pela } from 'lib/conditionals/character/1100/Pela'
import { Acheron } from 'lib/conditionals/character/1300/Acheron'
import {
  type MainStats,
  Parts,
  Sets,
  Stats,
} from 'lib/constants/constants'
import {
  advise,
  wearLeveled,
} from 'lib/relics/salvage/advisor'
import { DropQuantiles } from 'lib/relics/salvage/dropQuantiles'
import {
  createRandom,
  simulateDrop,
  simulateLeveling,
} from 'lib/relics/salvage/dropSimulation'
import { FARMING_DOMAINS } from 'lib/relics/salvage/farmingDomains'
import { planFarming } from 'lib/relics/salvage/farmingPlan'
import { planLeveling } from 'lib/relics/salvage/levelPlan'
import { prepareAdvisor } from 'lib/relics/salvage/prepareAdvisor'
import {
  acheronMeta,
  finished,
  line,
  makeDemand,
  makeRelic,
  scorer,
  strong,
  UNWANTED,
  WANTED,
  weak,
} from 'lib/relics/salvage/salvageFixtures'
import {
  DEFAULT_SALVAGER_SESSION,
  DemandGroup,
  LevelKind,
  type RelicSalvagerSession,
  type SalvageDemand,
  SalvageVerdict,
} from 'lib/relics/salvage/salvageTypes'
import type { Character } from 'types/character'
import type { Relic } from 'types/relic'
import {
  describe,
  expect,
  it,
} from 'vitest'

const ORNAMENT = Sets.IzumoGenseiAndTakamaDivineRealm
const ACHERON_MAINS: [Parts, MainStats][] = [
  [Parts.Head, Stats.HP],
  [Parts.Hands, Stats.ATK],
  [Parts.Body, Stats.CR],
  [Parts.Feet, Stats.ATK_P],
  [Parts.PlanarSphere, Stats.Lightning_DMG],
  [Parts.LinkRope, Stats.ATK_P],
]
const fullSet = (make: (overrides: Partial<Relic>) => Relic, overrides: Partial<Relic> = {}) =>
  ACHERON_MAINS.map(([part, stat], i) => make({ part, main: { stat, value: 1 }, set: i < 4 ? WANTED : ORNAMENT, ...overrides }))
const wearing = (relics: Relic[]): SalvageDemand['equipped'] => Object.fromEntries(relics.map((relic) => [relic.part, relic]))

describe('simulated drops', () => {
  const quantiles = new DropQuantiles()

  it('are repeatable and follow the rules of the game', () => {
    const roll = () => {
      const random = createRandom(3)
      return Array.from({ length: 200 }, (_, i) => simulateLeveling(simulateDrop(String(i), [WANTED, UNWANTED], random), 15, random))
    }
    const relics = roll()
    expect(roll()).toEqual(relics)
    for (const { substats, main } of relics) {
      expect(new Set(substats.map(({ stat }) => stat)).size).toBe(4)
      expect(substats.some(({ stat }) => (stat as string) === main.stat)).toBe(false)
    }
  })

  it('set a bar that can be reached: the best share of drops is as big as asked for', () => {
    const shares = [0.2, 0.05, 0.01]
    const units = shares.map((share) => quantiles.unitsForBest(share, Stats.HP, acheronMeta))
    expect(units).toEqual(units.slice().sort((a, b) => a - b))
    shares.forEach((share, i) => expect(1 - quantiles.shareBelow(units[i], Stats.HP, acheronMeta)).toBeCloseTo(share, 1))
  })
})

describe('leveling plan', () => {
  const goodDrop = () => 30
  const plan = (loose: Relic[], demands: SalvageDemand[]) => planLeveling(loose, demands, goodDrop)

  it('fills empty slots before chasing upgrades, one relic per slot', () => {
    const [head, hands] = [strong(), strong({ part: Parts.Hands, main: { stat: Stats.ATK, value: 1 } })]
    const worn = finished({ substats: [line(Stats.CR, 2), line(Stats.HP, 3), line(Stats.DEF, 2), line(Stats.RES, 2)] })
    const advice = plan([head, strong(), hands], [makeDemand({ equipped: { Head: worn } })])
    expect(advice.map(({ kind }) => kind)).toEqual([LevelKind.OPEN_SLOT, LevelKind.UPGRADE])
    expect(advice[0].relicId).toBe(hands.id)
  })

  it('takes sure upgrades up in steps, as the last levels cost the most', () => {
    const wrongMain = finished({
      part: Parts.Body,
      main: { stat: Stats.DEF_P, value: 54 },
      substats: [line(Stats.HP, 3), line(Stats.DEF, 3), line(Stats.RES, 2), line(Stats.HP_P)],
    })
    const levels = [0, 9, 12].map((enhance) => {
      const body = strong({ part: Parts.Body, main: { stat: Stats.CR, value: 1 }, enhance })
      return plan([body], [makeDemand({ equipped: { Body: wrongMain } })])[0]
    })
    expect(levels.map(({ kind }) => kind)).toEqual([LevelKind.UPGRADE, LevelKind.UPGRADE, LevelKind.UPGRADE])
    expect(levels.map(({ levelTo }) => levelTo)).toEqual([9, 12, 15])
    expect(levels.every(({ goal }) => goal === 15)).toBe(true)
  })

  it('stops at the first check', () => {
    const worn = finished({ substats: [line(Stats.CR, 3), line(Stats.CD, 3), line(Stats.ATK_P), line(Stats.DEF, 2)] })
    const [advice] = plan([strong()], [makeDemand({ equipped: { Head: worn } })])
    expect(advice.stopPoints.length).toBeGreaterThan(0)
    expect(advice.levelTo).toBe(advice.stopPoints[0].level)
  })

  it('leaves relics alone that are finished, hopeless, or for someone nobody plays', () => {
    const best = finished({ substats: [line(Stats.CR, 6), line(Stats.CD, 4), line(Stats.ATK_P), line(Stats.SPD)] })
    expect(plan([finished(), weak()], [makeDemand({ equipped: { Head: best } })])).toEqual([])
    expect(plan([strong()], [makeDemand({ group: DemandGroup.OWNED, weight: 0 })])).toEqual([])
  })
})

describe('farming plan', () => {
  const domainOf = (set: string) => FARMING_DOMAINS.find((domain) => (domain.sets as string[]).includes(set))!.id

  it('plans a week in the domains of wanted sets and is repeatable', () => {
    const plan = planFarming([makeDemand()])
    expect(planFarming([makeDemand()])).toEqual(plan)
    expect(plan.steps.reduce((sum, { days }) => sum + days, 0)).toBe(7)
    const wanted = [WANTED, Sets.MusketeerOfWildWheat, ORNAMENT].map(domainOf)
    plan.steps.forEach(({ domainId }) => expect(wanted).toContain(domainId))
  })

  it('goes where the gear is missing', () => {
    const relics = fullSet(finished)
    const [cavern, planar] = [relics.slice(0, 4), relics.slice(4)]
    const first = (equipped: Relic[]) => planFarming([makeDemand({ equipped: wearing(equipped) })]).steps[0].domainId
    expect(first(planar)).toBe(domainOf(WANTED))
    expect(first(cavern)).toBe(domainOf(ORNAMENT))
  })

  it('does not craft a relic that only has to be leveled', () => {
    const meta = { ...acheronMeta, parts: { ...acheronMeta.parts, [Parts.Body]: [Stats.OHB] } }
    const demand = makeDemand({ meta })
    const body = makeRelic({ part: Parts.Body, main: { stat: Stats.OHB, value: 5.5 } })
    const levelPlan = planLeveling([body], [demand], () => 0)
    expect(levelPlan.map(({ relicId }) => relicId)).toEqual([body.id])
    const crafted = (demands: SalvageDemand[]) => planFarming(demands).crafts.map(({ part }) => part)
    expect(crafted([demand])).toContain(Parts.Body)
    expect(crafted(wearLeveled([demand], levelPlan, [body]))).not.toContain(Parts.Body)
  })

  it('counts planned characters unless told not to, and nobody else', () => {
    const steps = (group: DemandGroup, weight: number) => planFarming([makeDemand({ group, weight })]).steps.length
    expect(steps(DemandGroup.PLANNED, 0.5)).toBeGreaterThan(0)
    expect(steps(DemandGroup.PLANNED, 0)).toBe(0)
    expect(steps(DemandGroup.OWNED, 0)).toBe(0)
  })
})

describe('advise', () => {
  const makeCharacter = (id: Character['id'], relics: Relic[] = []) =>
    ({ id, equipped: Object.fromEntries(relics.map((relic) => [relic.part, relic.id])), builds: [], form: {} }) as unknown as Character
  const run = (characters: Character[], relics: Relic[], session: Partial<RelicSalvagerSession> = {}) =>
    advise(structuredClone(prepareAdvisor({ ...DEFAULT_SALVAGER_SESSION, usedCharacters: [Acheron.id], ...session }, characters, relics).input))

  const poorly = { substats: [line(Stats.HP, 3), line(Stats.DEF, 3), line(Stats.RES, 2), line(Stats.DEF_P)] }

  it('suggests loose relics that are better, and never salvages them', () => {
    const worn = fullSet(finished, { ...poorly, equippedBy: Acheron.id })
    const better = fullSet(finished)
    const { loadouts, results } = run([makeCharacter(Acheron.id, worn)], [...worn, ...better])
    expect(loadouts).toHaveLength(1)
    expect(loadouts[0].gain).toBeGreaterThan(0.03)
    const picked = loadouts[0].changes.map(({ to }) => to)
    expect(better.map(({ id }) => id)).toEqual(expect.arrayContaining(picked))
    results.filter(({ relicId }) => picked.includes(relicId)).forEach(({ verdict }) => expect(verdict).toBe(SalvageVerdict.KEEP))
  })

  it('suggests nothing if there is nothing better', () => {
    const worn = fullSet(finished, { equippedBy: Acheron.id })
    expect(run([makeCharacter(Acheron.id, worn)], [...worn, ...fullSet(finished, poorly)]).loadouts).toEqual([])
  })

  it('never takes relics from another character in use, but does from others', () => {
    const relics = fullSet(finished, { equippedBy: Pela.id })
    const characters = [makeCharacter(Acheron.id), makeCharacter(Pela.id, relics)]
    const taken = (usedCharacters: RelicSalvagerSession['usedCharacters']) =>
      run(characters, relics, { usedCharacters }).loadouts.filter(({ characterId }) => characterId === Acheron.id).length
    expect(taken([Acheron.id, Pela.id])).toBe(0)
    expect(taken([Acheron.id])).toBe(1)
  })

  it('keeps the pile of loose relics small over weeks of farming', () => {
    const random = createRandom(11)
    const worn = fullSet(finished, { ...poorly, equippedBy: Acheron.id })
    const characters = [makeCharacter(Acheron.id, worn), makeCharacter(Pela.id)]
    const session = { ...DEFAULT_SALVAGER_SESSION, usedCharacters: [Acheron.id] }
    const cavern = FARMING_DOMAINS.filter(({ type }) => type === 'cavern')
    let loose: Relic[] = []
    let id = 0

    for (let week = 0; week < 10; week++) {
      for (let i = 0; i < 80; i++) loose.push(simulateDrop(`drop-${id++}`, cavern[i % cavern.length].sets, random))
      for (let round = 0; round < 3; round++) {
        const { results } = advise(prepareAdvisor(session, characters, [...worn, ...loose]).input)
        const byId = new Map(results.map((result) => [result.relicId, result]))
        loose = loose.flatMap((relic) => {
          const { verdict, advice } = byId.get(relic.id)!
          if (verdict === SalvageVerdict.SALVAGE) return []
          return advice ? [simulateLeveling(relic, advice.levelTo, random)] : [relic]
        })
      }
    }
    expect(loose.length).toBeGreaterThan(15)
    expect(loose.length).toBeLessThan(100)
  }, 60000)

  it('has something to say about an empty account', () => {
    const output = run([makeCharacter(Acheron.id)], [makeRelic()])
    expect(output.levelPlan).toHaveLength(1)
    expect(output.farming.steps.length).toBeGreaterThan(0)
    expect(scorer.getMeta(Acheron.id)).toBeDefined()
  })
})
