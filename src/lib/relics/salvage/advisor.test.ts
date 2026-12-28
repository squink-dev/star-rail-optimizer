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
import { createWeakerCheck } from 'lib/relics/salvage/loadouts'
import { prepareAdvisor } from 'lib/relics/salvage/prepareAdvisor'
import { toStages } from 'lib/relics/salvage/relicStages'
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

const plan = (relics: Relic[], demands: SalvageDemand[]) => planLeveling({ relics, demands, profiles: new Map(), scenarios: [] })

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
    const worn = finished({ substats: [line(Stats.CR, 2), line(Stats.CD), line(Stats.HP, 3), line(Stats.DEF, 3)] })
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

describe('leveling rules', () => {
  const dps = [line(Stats.CR), line(Stats.CD), line(Stats.ATK_P), line(Stats.SPD)]

  it('never levels 4★ relics or unwanted sets, not even for an empty slot', () => {
    expect(plan([strong({ grade: 4 }), strong({ set: UNWANTED })], [makeDemand()])).toEqual([])
  })

  it('makes an exception for rare main stats, but only for a few levels', () => {
    const meta = scorer.getMeta(Pela.id)
    const rope = (enhance: Relic['enhance']) => makeRelic({ set: UNWANTED, part: Parts.LinkRope, main: { stat: Stats.ERR, value: 4 }, enhance, substats: dps })
    const demand = makeDemand({ characterId: Pela.id, meta: { ...meta, parts: { ...meta.parts, [Parts.LinkRope]: [Stats.ERR] } } })
    expect(plan([rope(0)], [demand])).toMatchObject([{ kind: LevelKind.MAIN_STAT, levelTo: 9, goal: 9 }])
    expect(plan([rope(9)], [demand])).toEqual([])
  })

  it('does not count on levels that a worn relic of an unwanted set never gets', () => {
    const substats = [line(Stats.CR), line(Stats.CD), line(Stats.HP, 3), line(Stats.DEF, 2)]
    const adviceOver = (worn: Partial<Relic>) => plan([strong({ enhance: 9 })], [makeDemand({ equipped: { Head: finished({ substats, ...worn }) } })])[0]
    expect(adviceOver({ set: UNWANTED, enhance: 9 })).toMatchObject({ kind: LevelKind.UPGRADE, gain: adviceOver({ set: UNWANTED, enhance: 15 }).gain })
    expect(adviceOver({ enhance: 9 }).kind).toBe(LevelKind.WORN)
  })

  it('makes planned characters wait', () => {
    expect(plan([strong()], [makeDemand({ group: DemandGroup.PLANNED, weight: 0.5 })])).toEqual([])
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
    const levelPlan = plan([body], [demand])
    expect(levelPlan.map(({ relicId }) => relicId)).toEqual([body.id])
    const crafted = (demands: SalvageDemand[]) => planFarming(demands).crafts.map(({ part }) => part)
    expect(crafted([demand])).toContain(Parts.Body)
    expect(crafted(wearLeveled([demand], levelPlan, [body]))).not.toContain(Parts.Body)
  })

  it('crafts energy ropes to replace those of unwanted sets or below 5★, unless there is a spare one', () => {
    const meta = { ...acheronMeta, parts: { ...acheronMeta.parts, [Parts.LinkRope]: [Stats.ERR, Stats.BE] } }
    const rope = (overrides: Partial<Relic>) => finished({ part: Parts.LinkRope, set: ORNAMENT, main: { stat: Stats.ERR, value: 19 }, ...overrides })
    const crafts = (worn: Relic, spares: Relic[] = []) =>
      planFarming([makeDemand({ meta, equipped: wearing([worn]) })], spares).crafts.filter(({ part }) => part === Parts.LinkRope)
    const suggestion = { characterId: Acheron.id, set: ORNAMENT, part: Parts.LinkRope, main: Stats.ERR, hasSetBonus: false }

    expect(crafts(rope({ set: Sets.BrokenKeel }))).toEqual([{ ...suggestion, replaces: 'OFF_SET' }])
    expect(crafts(rope({ grade: 4 }))).toEqual([{ ...suggestion, replaces: 'LOW_RARITY' }])
    expect(crafts(rope({}))).toEqual([])
    expect(crafts(rope({ set: Sets.BrokenKeel }), [rope({ enhance: 0 })])).toEqual([])
    // With a sphere of the set the rope completes the bonus
    const sphere = finished({ part: Parts.PlanarSphere, set: ORNAMENT, main: { stat: Stats.Lightning_DMG, value: 39 } })
    const [completing] = planFarming([makeDemand({ meta, equipped: wearing([rope({ grade: 4 }), sphere]) })]).crafts.filter(({ part }) =>
      part === Parts.LinkRope
    )
    expect(completing.hasSetBonus).toBe(true)
    // Break Effect drops often enough to farm it
    expect(crafts(rope({ set: Sets.BrokenKeel, main: { stat: Stats.BE, value: 64 } }))).toEqual([])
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

  it('does not break a full wanted set or drop the energy rope of a support', () => {
    const sets = { fourPiece: [WANTED], twoPiece: [], ornaments: [ORNAMENT] }
    const rope = (stat: MainStats) => finished({ part: Parts.LinkRope, set: ORNAMENT, main: { stat, value: 1 } })
    const wear = (relics: Relic[]) => Object.fromEntries(relics.map((relic) => [relic.part, toStages(relic).now]))
    const support = [...fullSet(finished).filter(({ part }) => part !== Parts.LinkRope), rope(Stats.ERR)]
    const isWeaker = createWeakerCheck(makeDemand({ sets }), [], undefined, wear(support))
    expect(isWeaker(wear(support))).toBe(false)
    expect(isWeaker(wear([...support, finished()]))).toBe(false)
    expect(isWeaker(wear([...support, finished({ set: UNWANTED })]))).toBe(true)
    expect(isWeaker(wear([...support, rope(Stats.ATK_P)]))).toBe(true)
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
    // Up to 100 for characters nobody plays, and a few more for Acheron
    expect(loose.length).toBeLessThan(130)
  }, 60000)

  it('spends relic EXP on relics that end up being worn', () => {
    const random = createRandom(5)
    const sets = FARMING_DOMAINS.filter((domain) => (domain.sets as string[]).some((set) => set === WANTED || set === ORNAMENT)).map((domain) => domain.sets)
    let relics = fullSet(finished, { ...poorly, equippedBy: Acheron.id })
    const spent = new Map<string, number>()
    const everWorn = new Set<string>()
    let id = 0

    for (let week = 0; week < 4; week++) {
      for (let i = 0; i < 80; i++) relics.push(simulateDrop(`drop-${id++}`, sets[i % sets.length], random))
      for (let round = 0; round < 10; round++) {
        const worn = relics.filter(({ equippedBy }) => equippedBy)
        const { loadouts, levelPlan } = run([makeCharacter(Acheron.id, worn)], relics)
        if (loadouts.length) {
          const wear = new Map(loadouts[0].changes.flatMap(({ from, to }) => [[from, undefined], [to, Acheron.id]] as const))
          loadouts[0].changes.forEach(({ to }) => everWorn.add(to))
          relics = relics.map((relic) => wear.has(relic.id) ? { ...relic, equippedBy: wear.get(relic.id) } : relic)
          continue
        }
        if (!levelPlan.length) break
        const advice = new Map(levelPlan.map((entry) => [entry.relicId, entry]))
        relics = relics.map((relic) => {
          const next = advice.get(relic.id)
          if (!next) return relic
          spent.set(relic.id, (spent.get(relic.id) ?? 0) + next.exp)
          return simulateLeveling(relic, next.levelTo, random)
        })
      }
    }
    const neverWorn = relics.filter(({ id: relicId }) => spent.has(relicId) && !everWorn.has(relicId))
    const sum = (values: Iterable<number>) => [...values].reduce((total, exp) => total + exp, 0)
    expect(sum(spent.values())).toBeGreaterThan(100000)
    // Some relics fail their checks, but nothing gets all the way without being worn
    expect(sum(neverWorn.map((relic) => spent.get(relic.id)!)) / sum(spent.values())).toBeLessThan(0.2)
    expect(neverWorn.filter(({ enhance }) => enhance === 15)).toEqual([])
  }, 60000)

  it('has something to say about an empty account', () => {
    const output = run([makeCharacter(Acheron.id)], [makeRelic()])
    expect(output.levelPlan).toHaveLength(1)
    expect(output.farming.steps.length).toBeGreaterThan(0)
    expect(scorer.getMeta(Acheron.id)).toBeDefined()
  })
})
