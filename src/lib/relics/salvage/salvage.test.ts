// @vitest-environment jsdom
import { Kafka } from 'lib/conditionals/character/1000/Kafka'
import { Pela } from 'lib/conditionals/character/1100/Pela'
import { Acheron } from 'lib/conditionals/character/1300/Acheron'
import {
  Parts,
  Sets,
  Stats,
  type SubStats,
  SubStatValues,
} from 'lib/constants/constants'
import {
  computeBar,
  evaluateSalvage,
  IdealScores,
  type SalvageInput,
} from 'lib/relics/salvage/evaluateSalvage'
import { FARMING_DOMAINS } from 'lib/relics/salvage/farmingDomains'
import { computeFarmingPriority } from 'lib/relics/salvage/farmingPriority'
import {
  averageOutcome,
  chanceToReach,
  computeRollOutlook,
  computeStopPoints,
} from 'lib/relics/salvage/rollOutlook'
import {
  buildSalvageDemands,
  groupCharacters,
} from 'lib/relics/salvage/salvageDemands'
import {
  DEFAULT_SALVAGE_OPTIONS,
  DEFAULT_SALVAGER_SESSION,
  DemandGroup,
  type SalvageDemand,
  SalvageReason,
  SalvageVerdict,
} from 'lib/relics/salvage/salvageTypes'
import { TOP_TIER_CHARACTERS } from 'lib/relics/salvage/topTierCharacters'
import { computeFutureScores } from 'lib/relics/scoring/futureScore'
import { RelicScorer } from 'lib/relics/scoring/relicScorer'
import {
  getSetFactor,
  OFF_SET_FACTOR,
  resolveSetPreference,
  type SetPreference,
  SetPreferenceSource,
  TWO_PIECE_SET_FACTOR,
  WANTED_SET_FACTOR,
} from 'lib/sets/recommendations/setPreferences'
import { Metadata } from 'lib/state/metadataInitializer'
import { getScoringMetadata } from 'lib/stores/scoring/scoringStore'
import type {
  Character,
  CharacterId,
} from 'types/character'
import type { Relic } from 'types/relic'
import {
  describe,
  expect,
  it,
} from 'vitest'

Metadata.initialize()

const scorer = new RelicScorer()
const acheronMeta = scorer.getMeta(Acheron.id)
const WANTED = Sets.PioneerDiverOfDeadWaters
const UNWANTED = Sets.PasserbyOfWanderingCloud
const SETS: SetPreference = { fourPiece: [WANTED], twoPiece: [Sets.MusketeerOfWildWheat], ornaments: [Sets.IzumoGenseiAndTakamaDivineRealm] }

let nextId = 0

function line(stat: SubStats, rolls = 1) {
  return { stat, value: SubStatValues[stat][5].mid * rolls }
}

function makeRelic(overrides: Partial<Relic> = {}): Relic {
  return {
    id: `relic-${nextId++}` as Relic['id'],
    set: WANTED,
    part: Parts.Head,
    grade: 5,
    enhance: 0,
    equippedBy: undefined,
    verified: true,
    ageIndex: 0,
    weightScore: 0,
    initialRolls: 4,
    main: { stat: Stats.HP, value: 112 },
    augmentedStats: {} as Relic['augmentedStats'],
    substats: [line(Stats.CR), line(Stats.CD), line(Stats.ATK_P), line(Stats.SPD)],
    previewSubstats: [],
    ...overrides,
  }
}

const strong = (overrides: Partial<Relic> = {}) => makeRelic(overrides)
const weak = (overrides: Partial<Relic> = {}) => makeRelic({ substats: [line(Stats.HP), line(Stats.DEF), line(Stats.DEF_P), line(Stats.RES)], ...overrides })
const finished = (overrides: Partial<Relic> = {}) =>
  makeRelic({ enhance: 15, substats: [line(Stats.CR, 3), line(Stats.CD, 3), line(Stats.ATK_P, 2), line(Stats.SPD)], ...overrides })

function makeDemand(overrides: Partial<SalvageDemand> = {}): SalvageDemand {
  return { characterId: Acheron.id, group: DemandGroup.USED, meta: acheronMeta, sets: SETS, equipped: {}, ...overrides }
}

function evaluate(relics: Relic[], overrides: Partial<SalvageInput> = {}) {
  return evaluateSalvage({
    relics,
    demands: [makeDemand()],
    allMetadata: [],
    keptRelicIds: [],
    savedBuildRelicIds: [],
    options: { ...DEFAULT_SALVAGE_OPTIONS, protectLastUsable: false },
    ...overrides,
  })
}

const outlookOf = (relic: Relic) => computeRollOutlook(relic, acheronMeta, new IdealScores().get(relic, acheronMeta))

describe('roll outlook', () => {
  it.each([
    ['+0 with 4 substats', makeRelic()],
    ['+0 with a known 4th substat', makeRelic({ substats: makeRelic().substats.slice(0, 3), previewSubstats: [line(Stats.SPD)] })],
    ['+9', makeRelic({ enhance: 9 })],
    ['finished', finished()],
  ])('expected outcome matches the average potential shown elsewhere: %s', (_, relic) => {
    const ideal = new IdealScores().get(relic, acheronMeta)
    const { average } = computeFutureScores(relic, acheronMeta, ideal, false)
    expect(averageOutcome(outlookOf(relic))).toBeCloseTo(average, 0)
  })

  it('chances fall as the target rises, and add up over hidden substats', () => {
    const outlook = outlookOf(makeRelic({ substats: makeRelic().substats.slice(0, 3) }))
    expect(outlook.branches.reduce((sum, branch) => sum + branch.probability, 0)).toBeCloseTo(1)
    const chances = [0, 30, 50, 70, 90, 150].map((pct) => chanceToReach(outlook, pct))
    expect(chances[0]).toBeCloseTo(1)
    expect(chances[5]).toBe(0)
    expect(chances).toEqual(chances.slice().sort((a, b) => b - a))
  })

  it('matches a simulation of the upgrades', () => {
    const relic = makeRelic()
    const outlook = outlookOf(relic)
    const { base, lines } = outlook.branches[0]
    let seed = 1
    const random = () => (seed = seed * 48271 % 2147483647) / 2147483647
    const runs = 40000
    let reached = 0
    for (let i = 0; i < runs; i++) {
      let raw = base
      for (let roll = 0; roll < outlook.rolls; roll++) {
        const { low, mid, high } = lines[Math.floor(random() * 4)]
        raw += [low, mid, high][Math.floor(random() * 3)]
      }
      if (outlook.toPct(raw) >= 65) reached++
    }
    expect(chanceToReach(outlook, 65)).toBeCloseTo(reached / runs, 1)
  })
})

describe('stop points', () => {
  it('sit exactly where the chance drops below the minimum', () => {
    const outlook = outlookOf(makeRelic())
    const target = averageOutcome(outlook)
    const stops = computeStopPoints(outlook, target, 0.2)
    expect(stops.length).toBeGreaterThan(0)

    for (const stop of stops) {
      if (stop.type !== 'rolls') throw new Error('expected roll checks')
      const { lines } = outlook.branches[0]
      const chanceFrom = (pct: number) =>
        chanceToReach({
          ...outlook,
          rolls: outlook.rolls - stop.rollsDone,
          branches: [{ probability: 1, base: outlook.toRaw(pct), lines, revealed: [] }],
        }, target)
      expect(chanceFrom(stop.minScore + 0.2)).toBeGreaterThanOrEqual(0.2)
      expect(chanceFrom(stop.minScore - 0.2)).toBeLessThan(0.2)
    }
  })

  it('are at upgrade levels before the last one', () => {
    const outlook = outlookOf(makeRelic())
    const levels = computeStopPoints(outlook, averageOutcome(outlook) + 5, 0.2).map((stop) => stop.level)
    expect(levels.every((level) => [3, 6, 9, 12].includes(level))).toBe(true)
  })

  it('ask for the new substat first if it is unknown', () => {
    const stops = computeStopPoints(outlookOf(makeRelic({ substats: [line(Stats.CR), line(Stats.CD), line(Stats.HP)] })), 55, 0.2)
    expect(stops).toMatchObject([{ type: 'reveal', level: 3 }])
  })
})

describe('level to', () => {
  const levelTo = (relic: Relic) => evaluate([relic])[0].levelTo

  it('is the first stop point', () => {
    // The relic to beat is good, so a few bad rolls can end it
    const equipped = finished({ substats: [line(Stats.CR, 3), line(Stats.CD, 3), line(Stats.ATK_P), line(Stats.DEF, 2)] })
    const [result] = evaluate([strong()], { demands: [makeDemand({ equipped: { [Parts.Head]: equipped } })] })
    expect(result.stopPoints.length).toBeGreaterThan(0)
    expect(result.levelTo).toBe(result.stopPoints[0].level)
    expect(result.levelTo).toBeLessThan(15)
  })

  it('is where a hidden substat shows up', () => {
    expect(levelTo(strong({ substats: strong().substats.slice(0, 3) }))).toBe(3)
  })

  it('is the maximum if there is nothing left to check', () => {
    expect(levelTo(strong({ enhance: 12, substats: [line(Stats.CR, 3), line(Stats.CD, 2), line(Stats.ATK_P, 2), line(Stats.SPD)] }))).toBe(15)
  })

  it('is empty for relics that are not worth leveling', () => {
    expect(levelTo(weak())).toBeUndefined()
    expect(levelTo(finished())).toBeUndefined()
  })
})

describe('sets', () => {
  it('weighs 4-piece, 2-piece and off-set relics', () => {
    const factor = (set: Relic['set'], part: Parts = Parts.Head, sets = SETS) => getSetFactor({ set, part }, sets)
    expect(factor(WANTED)).toBe(WANTED_SET_FACTOR)
    expect(factor(Sets.MusketeerOfWildWheat)).toBe(TWO_PIECE_SET_FACTOR)
    expect(factor(UNWANTED)).toBe(OFF_SET_FACTOR)
    expect(factor(Sets.IzumoGenseiAndTakamaDivineRealm, Parts.LinkRope)).toBe(WANTED_SET_FACTOR)
    expect(factor(Sets.BrokenKeel, Parts.LinkRope)).toBe(OFF_SET_FACTOR)
    expect(factor(UNWANTED, Parts.Head, { fourPiece: [], twoPiece: [], ornaments: [] })).toBe(WANTED_SET_FACTOR)
  })

  it('prefers the user list over the Prydwen default', () => {
    const metadata = getScoringMetadata(Pela.id)
    expect(resolveSetPreference(Pela.id, metadata, {}).source).toBe(SetPreferenceSource.PRYDWEN)
    expect(resolveSetPreference(Pela.id, metadata, { [Pela.id]: SETS })).toEqual({ sets: SETS, source: SetPreferenceSource.USER })
  })

  it('has every set in exactly one farming domain', () => {
    const sets = FARMING_DOMAINS.flatMap((domain) => domain.sets as string[])
    expect(sets.slice().sort()).toEqual(Object.values(Sets).slice().sort())
  })
})

describe('evaluateSalvage', () => {
  it('levels a strong +0 relic and salvages a weak one', () => {
    const [good, bad] = evaluate([strong(), weak()])
    expect(good.verdict).toBe(SalvageVerdict.LEVEL)
    expect(good.characterId).toBe(Acheron.id)
    expect(bad).toMatchObject({ verdict: SalvageVerdict.SALVAGE, reason: SalvageReason.FIT })
  })

  it('leaves out equipped relics and keeps the input order', () => {
    const relics = [weak(), strong({ equippedBy: Acheron.id }), strong()]
    expect(evaluate(relics).map((result) => result.relicId)).toEqual([relics[0].id, relics[2].id])
  })

  it('keeps finished relics instead of leveling them', () => {
    expect(evaluate([finished()])[0].verdict).toBe(SalvageVerdict.KEEP)
  })

  it('values an off-set relic at half', () => {
    const [wanted, off] = evaluate([strong(), strong({ set: UNWANTED })])
    expect(off.fits[0].averageFit).toBeCloseTo(wanted.fits[0].averageFit / 2)
  })

  it('only levels a relic that can beat the equipped one', () => {
    const best = finished({ equippedBy: Acheron.id, substats: [line(Stats.CR, 6), line(Stats.CD, 1), line(Stats.ATK_P), line(Stats.SPD)] })
    const worse = makeRelic({ substats: [line(Stats.CR), line(Stats.HP), line(Stats.DEF), line(Stats.RES)] })
    const open = evaluate([worse])[0].fits[0]
    const beaten = evaluate([worse], { demands: [makeDemand({ equipped: { Head: best } })] })[0].fits[0]
    expect(beaten.target).toBeGreaterThan(open.target)
    expect(beaten.upgradeChance).toBeLessThan(open.upgradeChance)
  })

  it('salvages 3 star relics', () => {
    expect(evaluate([strong({ grade: 3 })])[0]).toMatchObject({ verdict: SalvageVerdict.SALVAGE, reason: SalvageReason.LOW_RARITY })
  })

  it('protects locked relics only with the toggle on', () => {
    const relics = [weak({ locked: true })]
    const options = { ...DEFAULT_SALVAGE_OPTIONS, protectLastUsable: false }
    expect(evaluate(relics)[0].verdict).toBe(SalvageVerdict.SALVAGE)
    expect(evaluate(relics, { options: { ...options, protectLocked: true } })[0])
      .toMatchObject({ verdict: SalvageVerdict.KEEP, reason: SalvageReason.LOCKED })
  })

  it('protects manual keeps and saved builds', () => {
    const [a, b] = [weak(), weak()]
    expect(evaluate([a, b], { keptRelicIds: [a.id], savedBuildRelicIds: [b.id] })).toMatchObject([
      { verdict: SalvageVerdict.KEEP, reason: SalvageReason.MANUAL },
      { verdict: SalvageVerdict.KEEP, reason: SalvageReason.SAVED_BUILD },
    ])
  })

  it('keeps relics with exceptional rolls even if nobody wants the set', () => {
    const relic = finished({ set: UNWANTED, substats: [line(Stats.CR, 5), line(Stats.CD, 2), line(Stats.ATK_P), line(Stats.SPD)] })
    const demands = [makeDemand({ equipped: { Head: finished() } })]
    expect(evaluate([relic], { demands })[0].verdict).not.toBe(SalvageVerdict.KEEP)
    expect(evaluate([relic], { demands, allMetadata: [acheronMeta] })[0]).toMatchObject({ verdict: SalvageVerdict.KEEP, reason: SalvageReason.EXCEPTIONAL })
  })

  it('keeps the last usable piece until the slot is filled', () => {
    const spare = finished({ substats: [line(Stats.CR, 2), line(Stats.HP), line(Stats.DEF, 4), line(Stats.RES, 2)] })
    const options = { ...DEFAULT_SALVAGE_OPTIONS, strictness: 20 }
    expect(evaluate([spare], { options })[0]).toMatchObject({ verdict: SalvageVerdict.KEEP, reason: SalvageReason.LAST_USABLE })
    expect(evaluate([spare], { options: { ...options, protectLastUsable: false } })[0].verdict).not.toBe(SalvageVerdict.KEEP)
    expect(evaluate([spare], { options, demands: [makeDemand({ equipped: { Head: finished() } })] })[0].reason).toBe(SalvageReason.FIT)
  })

  it('keeps an off-set piece for a team character with an empty slot, but not over a wanted one', () => {
    const substats = [line(Stats.CR, 2), line(Stats.HP), line(Stats.DEF, 4), line(Stats.RES, 2)]
    const offSet = finished({ set: UNWANTED, substats })
    const options = { ...DEFAULT_SALVAGE_OPTIONS, strictness: 20 }
    const reasons = (relics: Relic[], demand: Partial<SalvageDemand> = {}) =>
      evaluate(relics, { options, demands: [makeDemand(demand)] }).map((result) => result.reason)

    expect(reasons([offSet])).toEqual([SalvageReason.LAST_USABLE])
    expect(reasons([offSet, finished({ substats })])).toEqual([SalvageReason.FIT, SalvageReason.LAST_USABLE])
    expect(reasons([offSet], { equipped: { Head: weak({ enhance: 15 }) } })).toEqual([SalvageReason.FIT])
    expect(reasons([offSet], { group: DemandGroup.PLANNED })).toEqual([SalvageReason.FIT])
  })

  it('lets top-tier characters save a relic, but never level it', () => {
    const topTier = makeDemand({ group: DemandGroup.TOP_TIER })
    const own = makeDemand({ characterId: Pela.id, meta: scorer.getMeta(Pela.id), sets: { ...SETS, fourPiece: [UNWANTED] } })

    expect(evaluate([finished()], { demands: [topTier] })[0]).toMatchObject({ verdict: SalvageVerdict.KEEP, characterId: Acheron.id })
    expect(evaluate([strong()], { demands: [topTier] })[0].verdict).toBe(SalvageVerdict.KEEP)
    expect(evaluate([weak()], { demands: [own, topTier] })[0]).toMatchObject({ verdict: SalvageVerdict.SALVAGE, characterId: Pela.id })
    expect(evaluate([strong()], { demands: [topTier, makeDemand()] })[0].verdict).toBe(SalvageVerdict.LEVEL)
  })

  it('suggests duplicates but always leaves the best three', () => {
    const relics = Array.from({ length: 5 }, () => finished())
    const options = { ...DEFAULT_SALVAGE_OPTIONS, protectLastUsable: false, suggestDuplicates: true }
    const duplicates = evaluate(relics, { options }).filter((result) => result.reason === SalvageReason.DUPLICATE)
    expect(duplicates).toHaveLength(2)
    expect(evaluate(relics).every((result) => result.reason === SalvageReason.FIT)).toBe(true)
  })

  it('does not call a finished relic a duplicate of unlevelled ones with only a better average', () => {
    const done = finished({ substats: [line(Stats.CR, 2), line(Stats.CD, 2), line(Stats.ATK_P), line(Stats.SPD)] })
    const unlevelled = Array.from({ length: 3 }, () => strong())
    const options = { ...DEFAULT_SALVAGE_OPTIONS, protectLastUsable: false, suggestDuplicates: true }
    const [result, ...others] = evaluate([done, ...unlevelled], { options })
    expect(others[0].fits[0].averageFit).toBeGreaterThan(result.fits[0].averageFit)
    expect(result.reason).not.toBe(SalvageReason.DUPLICATE)
  })

  it('never turns a level verdict into a duplicate', () => {
    const relics = [strong(), finished({ substats: [line(Stats.CR, 6), line(Stats.CD, 4), line(Stats.ATK_P), line(Stats.SPD)] })]
    relics.push({ ...relics[1], id: 'copy-1' as Relic['id'] }, { ...relics[1], id: 'copy-2' as Relic['id'] })
    const options = { ...DEFAULT_SALVAGE_OPTIONS, protectLastUsable: false, suggestDuplicates: true, minChance: 0.01 }
    expect(evaluate(relics, { options })[0].verdict).toBe(SalvageVerdict.LEVEL)
  })

  it('never gets more lenient as strictness rises', () => {
    const relics = [strong(), weak(), finished(), strong({ set: UNWANTED }), makeRelic({ enhance: 6 })]
    const salvaged = [-20, -10, 0, 10, 20].map((strictness) =>
      evaluate(relics, { options: { ...DEFAULT_SALVAGE_OPTIONS, protectLastUsable: false, strictness } })
        .filter((result) => result.verdict === SalvageVerdict.SALVAGE).length
    )
    expect(salvaged).toEqual(salvaged.slice().sort((a, b) => a - b))
  })

  it('asks for review if there is nobody to judge for', () => {
    expect(evaluate([strong()], { demands: [] })[0].verdict).toBe(SalvageVerdict.REVIEW)
  })

  it('bases the bar on equipped gear, within limits', () => {
    expect(computeBar(DemandGroup.USED, undefined, 0)).toBe(30)
    expect(computeBar(DemandGroup.USED, 60, 0)).toBe(55)
    expect(computeBar(DemandGroup.USED, 99, 0)).toBe(75)
    expect(computeBar(DemandGroup.OWNED, 99, 5)).toBe(55)
  })
})

describe('demands', () => {
  const character = (id: CharacterId, equipped: Character['equipped'] = {}) => ({ id, equipped, builds: [], form: {} } as unknown as Character)
  const relic = strong({ equippedBy: Kafka.id })
  const characters = [character(Kafka.id, { Head: relic.id }), character(Pela.id)]

  it('uses geared characters until a team exists', () => {
    expect([...groupCharacters(DEFAULT_SALVAGER_SESSION, characters)]).toEqual([[Kafka.id, DemandGroup.USED], [Pela.id, DemandGroup.OWNED]])
    const session = { ...DEFAULT_SALVAGER_SESSION, teams: [[Pela.id, null, null, null]], plannedCharacters: [Acheron.id], ignoredCharacters: [Kafka.id] }
    expect([...groupCharacters(session, characters)]).toEqual([[Pela.id, DemandGroup.USED], [Acheron.id, DemandGroup.PLANNED]])
  })

  it('adds top-tier characters the player has no version of, if asked', () => {
    const topTier = (owned: string[], changes: Partial<typeof DEFAULT_SALVAGER_SESSION> = {}) => {
      const session = { ...DEFAULT_SALVAGER_SESSION, options: { ...DEFAULT_SALVAGE_OPTIONS, considerTopTier: true }, ...changes }
      const groups = groupCharacters(session, owned.map((id) => character(id as CharacterId)))
      return [...groups].filter(([, group]) => group === DemandGroup.TOP_TIER).map(([id]) => id)
    }

    expect(topTier([], { options: DEFAULT_SALVAGE_OPTIONS })).toEqual([])
    expect(topTier([])).toEqual(TOP_TIER_CHARACTERS)
    expect(TOP_TIER_CHARACTERS.every((id) => getScoringMetadata(id))).toBe(true)
    // The unbuffed Huohuo and the other Elation Trailblazer count as the same characters
    expect(topTier(['1217', '8009'])).toEqual(TOP_TIER_CHARACTERS.filter((id) => id !== '1217b1' && id !== '8010'))
    expect(topTier([], { plannedCharacters: [Acheron.id] })).not.toContain(Acheron.id)
    expect(topTier([], { ignoredCharacters: [Acheron.id] })).not.toContain(Acheron.id)
  })

  it('collects equipped relics', () => {
    const [kafka] = buildSalvageDemands(DEFAULT_SALVAGER_SESSION, characters, { [relic.id]: relic }, (id) => scorer.getMeta(id), getScoringMetadata)
    expect(kafka.equipped).toEqual({ Head: relic })
  })
})

describe('farming priority', () => {
  it('ranks the domains of wanted sets first and is repeatable', () => {
    const results = computeFarmingPriority([makeDemand()])
    const domainOf = (set: string) => FARMING_DOMAINS.find((domain) => (domain.sets as string[]).includes(set))!.id
    const top = results.filter((result) => result.gainPerRun > 0).map((result) => result.domainId)
    expect(top.slice().sort()).toEqual([WANTED, Sets.MusketeerOfWildWheat, Sets.IzumoGenseiAndTakamaDivineRealm].map(domainOf).sort())
    expect(top.indexOf(domainOf(WANTED))).toBeLessThan(top.indexOf(domainOf(Sets.MusketeerOfWildWheat)))
    expect(computeFarmingPriority([makeDemand()])).toEqual(results)
  })

  it('gives less for slots that are already good', () => {
    const wanted = (demand: SalvageDemand) => computeFarmingPriority([demand])[0]
    const filled = makeDemand({ equipped: { Head: finished(), Hands: finished({ part: Parts.Hands, main: { stat: Stats.ATK, value: 352 } }) } })
    expect(wanted(filled).gainPerRun).toBeLessThan(wanted(makeDemand()).gainPerRun)
    expect(wanted(filled).runsPerUpgrade).toBeGreaterThan(wanted(makeDemand()).runsPerUpgrade)
  })

  it('ignores characters that are not on a team', () => {
    expect(computeFarmingPriority([makeDemand({ group: DemandGroup.OWNED })])).toEqual([])
  })
})
