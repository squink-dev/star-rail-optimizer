// @vitest-environment jsdom
import { Kafka } from 'lib/conditionals/character/1000/Kafka'
import { Pela } from 'lib/conditionals/character/1100/Pela'
import { Acheron } from 'lib/conditionals/character/1300/Acheron'
import {
  Parts,
  Sets,
  Stats,
} from 'lib/constants/constants'
import { getRelicPosition } from 'lib/relics/relicPosition'
import {
  applyBuildCheck,
  type BuildRelic,
  type BuildScore,
  checkBuilds,
  findBestBuild,
  findNeededRelics,
} from 'lib/relics/salvage/buildCheck'
import { prepareBuilds } from 'lib/relics/salvage/buildScenarios'
import {
  getTier,
  Tier,
} from 'lib/relics/salvage/characterTiers'
import { DropQuantiles } from 'lib/relics/salvage/dropQuantiles'
import {
  evaluateSalvage,
  futureLimit,
  keepShare,
  type SalvageInput,
} from 'lib/relics/salvage/evaluateSalvage'
import { FARMING_DOMAINS } from 'lib/relics/salvage/farmingDomains'
import { IdealScores } from 'lib/relics/salvage/gearValue'
import { toStages } from 'lib/relics/salvage/relicStages'
import {
  averageOutcome,
  chanceToReachUnits,
  computeRollOutlook,
  computeStopPoints,
} from 'lib/relics/salvage/rollOutlook'
import { getSalvageChecklist } from 'lib/relics/salvage/salvageChecklist'
import {
  buildSalvageDemands,
  groupCharacters,
} from 'lib/relics/salvage/salvageDemands'
import {
  acheronMeta,
  finished,
  line,
  makeDemand,
  makeRelic,
  scorer,
  SETS,
  strong,
  UNWANTED,
  WANTED,
  weak,
} from 'lib/relics/salvage/salvageFixtures'
import { normalizeSalvagerSession } from 'lib/relics/salvage/salvagerSession'
import {
  DEFAULT_SALVAGE_OPTIONS,
  DEFAULT_SALVAGER_SESSION,
  DemandGroup,
  type KeepRules,
  LevelKind,
  RULES_VERSION,
  type SalvageDemand,
  SalvageReason,
  type SalvageResult,
  SalvageVerdict,
} from 'lib/relics/salvage/salvageTypes'
import { computeFutureScores } from 'lib/relics/scoring/futureScore'
import {
  getSetFactor,
  OFF_SET_FACTOR,
  resolveSetPreference,
  SetPreferenceSource,
  TWO_PIECE_SET_FACTOR,
  WANTED_SET_FACTOR,
} from 'lib/sets/recommendations/setPreferences'
import { getGameMetadata } from 'lib/state/gameMetadata'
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

const quantiles = new DropQuantiles()

function evaluate(relics: Relic[], overrides: Partial<SalvageInput> = {}) {
  return evaluateSalvage({
    relics,
    demands: [makeDemand()],
    quantiles,
    reserved: new Map(),
    levelPlan: [],
    keptRelicIds: [],
    savedBuildRelicIds: [],
    options: DEFAULT_SALVAGE_OPTIONS,
    ...overrides,
  })
}

const outlookOf = (relic: Relic) => computeRollOutlook(relic, acheronMeta, new IdealScores().get(relic, acheronMeta))
const chanceAt = () => 0.2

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
    const chances = [0, 15, 25, 35, 45, 100].map((units) => chanceToReachUnits(outlook, units))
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
      if (raw >= 36) reached++
    }
    expect(chanceToReachUnits(outlook, 36)).toBeCloseTo(reached / runs, 1)
  })
})

describe('stop points', () => {
  it('ask for as many good rolls as it takes to keep the minimum chance', () => {
    const outlook = outlookOf(makeRelic())
    const { base, lines } = outlook.branches[0]
    const target = 32
    const stops = computeStopPoints(outlook, target, chanceAt)
    expect(stops.length).toBeGreaterThan(0)

    for (const stop of stops) {
      if (stop.type !== 'rolls') throw new Error('expected roll checks')
      expect([3, 6, 9, 12]).toContain(stop.level)
      const mean = (of: typeof lines) => of.reduce((sum, { mid }) => sum + mid, 0) / of.length
      const good = lines.filter(({ stat }) => stop.goodStats.includes(stat))
      const rest = lines.filter(({ stat }) => !stop.goodStats.includes(stat))
      const chanceWith = (hits: number) => {
        const rolled = hits * mean(good) + (rest.length ? (stop.rollsDone - hits) * mean(rest) : 0)
        const left = { ...outlook, rolls: outlook.rolls - stop.rollsDone, branches: [{ ...outlook.branches[0], base: base + rolled }] }
        return chanceToReachUnits(left, target)
      }
      expect(chanceWith(stop.minGoodRolls)).toBeGreaterThanOrEqual(0.2)
      if (stop.minGoodRolls > 0) expect(chanceWith(stop.minGoodRolls - 1)).toBeLessThan(0.2)
    }
  })

  it('ask for the new substat first if it is unknown', () => {
    const outlook = outlookOf(makeRelic({ substats: [line(Stats.CR), line(Stats.CD), line(Stats.HP)] }))
    expect(computeStopPoints(outlook, 30, chanceAt)).toMatchObject([{ type: 'reveal', level: 3 }])
    // Nothing to check if any substat will do
    expect(computeStopPoints(outlook, 5, chanceAt)).toEqual([])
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
  const owned = (overrides: Partial<SalvageDemand> = {}) => makeDemand({ group: DemandGroup.OWNED, tier: Tier.T0, weight: 0, ...overrides })
  const planned = (overrides: Partial<SalvageDemand> = {}) => makeDemand({ group: DemandGroup.PLANNED, weight: 0.5, ...overrides })
  // Better than 97%, 91% and nearly none of all drops
  const great = (overrides: Partial<Relic> = {}) =>
    finished({ substats: [line(Stats.CR, 3), line(Stats.CD, 2), line(Stats.ATK_P), line(Stats.SPD, 3)], ...overrides })
  const solid = (overrides: Partial<Relic> = {}) =>
    finished({ substats: [line(Stats.CR, 2), line(Stats.CD, 2), line(Stats.ATK_P), line(Stats.SPD, 4)], ...overrides })
  const poor = (overrides: Partial<Relic> = {}) =>
    finished({ substats: [line(Stats.CR), line(Stats.HP, 3), line(Stats.DEF, 3), line(Stats.RES, 2)], ...overrides })

  it('leaves out equipped relics and keeps the input order', () => {
    const relics = [weak(), strong({ equippedBy: Acheron.id }), strong()]
    expect(evaluate(relics).map((result) => result.relicId)).toEqual([relics[0].id, relics[2].id])
  })

  it('compares relics for a character in use with what they wear', () => {
    const wearing = (relic: Relic) => ({ demands: [makeDemand({ equipped: { Head: relic } })] })
    expect(evaluate([solid()], wearing(poor()))[0].verdict).toBe(SalvageVerdict.KEEP)
    expect(evaluate([solid()], wearing(great()))[0].verdict).toBe(SalvageVerdict.SALVAGE)
    expect(evaluate([strong()], wearing(poor()))[0].fits[0].chance).toBeGreaterThan(evaluate([strong()], wearing(finished()))[0].fits[0].chance)
  })

  it('leaves close calls to the player', () => {
    const [result] = evaluate([solid()], { demands: [makeDemand({ equipped: { Head: solid() } })] })
    expect(result).toMatchObject({ verdict: SalvageVerdict.REVIEW, reason: SalvageReason.CLOSE })
  })

  it('keeps only the better drops for characters nobody plays yet', () => {
    for (const demand of [owned(), owned({ group: DemandGroup.UNOWNED }), planned()]) {
      const [good, bad] = evaluate([great(), poor()], { demands: [demand] })
      expect(good).toMatchObject({ verdict: SalvageVerdict.KEEP, characterId: Acheron.id })
      expect(bad.verdict).toBe(SalvageVerdict.SALVAGE)
    }
    // The wrong set or main stat is no use to them
    const others = [great({ set: UNWANTED }), great({ part: Parts.Body, main: { stat: Stats.DEF_P, value: 54 } })]
    expect(evaluate(others, { demands: [owned()] }).map(({ fits }) => fits)).toEqual([[], []])
  })

  it('tests promising drops for them with a few cheap levels, then stops', () => {
    const [start, tested] = evaluate([strong(), great({ enhance: 6 })], { demands: [owned()] })
    expect(start).toMatchObject({ verdict: SalvageVerdict.LEVEL, reason: SalvageReason.TEST, advice: { kind: LevelKind.TEST } })
    expect(start.advice!.levelTo).toBeLessThanOrEqual(6)
    expect(tested).toMatchObject({ verdict: SalvageVerdict.KEEP, reason: SalvageReason.PROMISING })
    expect(evaluate([weak()], { demands: [owned()] })[0].verdict).toBe(SalvageVerdict.SALVAGE)
  })

  it('does not keep a relic an unused character already wears better than', () => {
    const best = finished({ substats: [line(Stats.CR, 6), line(Stats.CD, 5), line(Stats.ATK_P), line(Stats.SPD)] })
    expect(evaluate([great()], { demands: [owned({ equipped: { Head: best } })] })[0].fits[0].chance).toBe(0)
  })

  it('takes the leveling plan and reserved relics over', () => {
    const [leveled, reserved] = [weak(), weak()]
    const advice = { relicId: leveled.id, characterId: Acheron.id, kind: LevelKind.OPEN_SLOT, levelTo: 9, goal: 9, stopPoints: [], chance: 1, exp: 1 }
    expect(evaluate([leveled, reserved], { levelPlan: [advice], reserved: new Map([[reserved.id, makeDemand()]]) })).toMatchObject([
      { verdict: SalvageVerdict.LEVEL, reason: SalvageReason.UPGRADE, advice },
      { verdict: SalvageVerdict.KEEP, reason: SalvageReason.LOADOUT },
    ])
  })

  it('salvages 3 star relics', () => {
    expect(evaluate([strong({ grade: 3 })])[0]).toMatchObject({ verdict: SalvageVerdict.SALVAGE, reason: SalvageReason.LOW_RARITY })
  })

  const geared = { demands: [makeDemand({ equipped: { Head: great() } })] }

  it('protects locked relics only with the toggle on', () => {
    const relics = [weak({ locked: true })]
    expect(evaluate(relics, geared)[0].verdict).toBe(SalvageVerdict.SALVAGE)
    expect(evaluate(relics, { ...geared, options: { ...DEFAULT_SALVAGE_OPTIONS, protectLocked: true } })[0])
      .toMatchObject({ verdict: SalvageVerdict.KEEP, reason: SalvageReason.LOCKED })
  })

  it('protects manual keeps and saved builds', () => {
    const [a, b] = [weak(), weak()]
    expect(evaluate([a, b], { ...geared, keptRelicIds: [a.id], savedBuildRelicIds: [b.id] })).toMatchObject([
      { verdict: SalvageVerdict.KEEP, reason: SalvageReason.MANUAL },
      { verdict: SalvageVerdict.KEEP, reason: SalvageReason.SAVED_BUILD },
    ])
  })

  it('always salvages 4★ relics, even good ones that a character could wear', () => {
    const relic = finished({ grade: 4, enhance: 12 })
    expect(evaluate([relic], { demands: [makeDemand()] })[0]).toMatchObject({ verdict: SalvageVerdict.SALVAGE, reason: SalvageReason.LOW_RARITY })
    expect(evaluate([relic], { keptRelicIds: [relic.id] })[0].verdict).toBe(SalvageVerdict.KEEP)
  })

  it('does not keep relics of unwanted sets, whatever their rolls', () => {
    const relic = finished({ set: UNWANTED, substats: [line(Stats.CR, 5), line(Stats.CD, 4), line(Stats.ATK_P), line(Stats.SPD)] })
    for (const demand of [owned(), makeDemand()]) {
      expect(evaluate([relic], { demands: [demand] })[0].verdict).toBe(SalvageVerdict.SALVAGE)
    }
  })

  it('keeps the last relic with a rare main stat, but not a second one', () => {
    const rope = () => weak({ set: Sets.BrokenKeel, part: Parts.LinkRope, main: { stat: Stats.ERR, value: 19 }, enhance: 15 })
    const demands = [owned({ characterId: Pela.id, meta: scorer.getMeta(Pela.id) })]
    const reasons = evaluate([rope(), rope()], { demands }).map(({ reason }) => reason)
    expect(reasons.filter((reason) => reason === SalvageReason.LAST_MAIN_STAT)).toHaveLength(1)
  })

  it('keeps a few copies of the same kind, and the best ones', () => {
    const relics = Array.from({ length: 20 }, (_, i) => great({ ageIndex: i }))
    const best = great({ substats: [line(Stats.CR, 3), line(Stats.CD, 2.4), line(Stats.ATK_P), line(Stats.SPD, 2)] })
    const kept = (demand: SalvageDemand, strictness: -1 | 0 | 1 = 0) =>
      evaluate([...relics, best], { demands: [demand], options: { ...DEFAULT_SALVAGE_OPTIONS, strictness } })
        .filter((result) => result.verdict === SalvageVerdict.KEEP)
    // The next upgrade is all that counts for someone in use
    expect(kept(makeDemand())).toHaveLength(4)
    expect(kept(planned())).toHaveLength(5)
    expect(kept(owned())).toHaveLength(5)
    expect(kept(owned(), -1)).toHaveLength(6)
    expect(kept(owned()).map(({ relicId }) => relicId)).toContain(best.id)
  })

  it('limits what is kept for characters nobody plays, all of them together', () => {
    const sets = FARMING_DOMAINS.filter(({ type }) => type === 'cavern').flatMap((domain) => domain.sets) as Relic['set'][]
    const relics = sets.flatMap((set) => [Parts.Head, Parts.Hands].flatMap((part) => Array.from({ length: 4 }, () => great({ set, part }))))
    const demands = [owned({ sets: { ...SETS, fourPiece: sets as typeof SETS.fourPiece } })]
    const results = evaluate(relics, { demands })
    expect(relics.length).toBeGreaterThan(futureLimit(DEFAULT_SALVAGE_OPTIONS))
    expect(results.filter(({ reason }) => reason === SalvageReason.GOOD)).toHaveLength(futureLimit(DEFAULT_SALVAGE_OPTIONS))
    expect(results.some(({ reason }) => reason === SalvageReason.LIMIT)).toBe(true)
  })

  it('does not let a fresh drop push out a relic that turned out well', () => {
    const [done, ...others] = evaluate([solid(), ...Array.from({ length: 5 }, () => strong())])
    expect(others[0].fits[0].averagePct).toBeGreaterThan(0)
    expect(done.reason).toBe(SalvageReason.BACKUP)
  })

  it('never keeps more when asked to salvage more', () => {
    const relics = [strong(), weak(), solid(), great(), poor(), strong({ set: UNWANTED }), makeRelic({ enhance: 6 })]
    const demands = [makeDemand({ equipped: { Head: poor() } }), owned()]
    const salvaged = ([-1, 0, 1] as const).map((strictness) =>
      evaluate(relics, { demands, options: { ...DEFAULT_SALVAGE_OPTIONS, strictness } }).filter((result) => result.verdict === SalvageVerdict.SALVAGE).length
    )
    expect(salvaged).toEqual(salvaged.slice().sort((a, b) => a - b))
  })

  it('asks for review if there is nobody to judge for', () => {
    expect(evaluate([strong()], { demands: [] })[0].verdict).toBe(SalvageVerdict.REVIEW)
  })

  it('asks for more the lower the tier', () => {
    const share = (tier: Tier, strictness: -1 | 0 | 1 = 0) =>
      keepShare({ group: DemandGroup.UNOWNED, tier: tier as SalvageDemand['tier'] }, { ...DEFAULT_SALVAGE_OPTIONS, strictness })
    expect([Tier.T0, Tier.T1, Tier.T3].map((tier) => share(tier))).toEqual([0.1, 0.05, 0.02])
    expect([share(Tier.T0, -1), share(Tier.T0, 1)]).toEqual([0.2, 0.05])
    expect(keepShare({ group: DemandGroup.PLANNED }, DEFAULT_SALVAGE_OPTIONS)).toBe(0.2)
  })
})

describe('demands', () => {
  const character = (id: CharacterId, equipped: Character['equipped'] = {}) => ({ id, equipped, builds: [], form: {} } as unknown as Character)
  const relic = strong({ equippedBy: Kafka.id })
  const characters = [character(Kafka.id, { Head: relic.id }), character(Pela.id)]

  const ARLAN = '1008' as CharacterId

  it('uses geared characters until the player picks some', () => {
    const owned = { group: DemandGroup.OWNED, tier: Tier.T4 }
    const own = { ...DEFAULT_SALVAGER_SESSION, options: { ...DEFAULT_SALVAGE_OPTIONS, considerTopTier: false } }
    expect([...groupCharacters(own, characters)]).toEqual([[Kafka.id, { group: DemandGroup.USED }], [Pela.id, owned]])

    const session = { ...own, usedCharacters: [Pela.id], plannedCharacters: [Acheron.id], ignoredCharacters: [Kafka.id] }
    expect([...groupCharacters(session, characters)]).toEqual([
      [Pela.id, { group: DemandGroup.USED }],
      [Acheron.id, { group: DemandGroup.PLANNED }],
    ])
  })

  it('leaves out the lowest tier, unless the player uses it', () => {
    expect(getTier(ARLAN)).toBe(Tier.T5)
    const withArlan = [...characters, character(ARLAN)]
    expect(groupCharacters(DEFAULT_SALVAGER_SESSION, withArlan).has(ARLAN)).toBe(false)
    expect(groupCharacters({ ...DEFAULT_SALVAGER_SESSION, usedCharacters: [ARLAN] }, withArlan).get(ARLAN)?.group).toBe(DemandGroup.USED)
  })

  it('has a tier for every character in the game', () => {
    const missing = (Object.keys(getGameMetadata().characters) as CharacterId[]).filter((id) => !getTier(id))
    expect(missing).toEqual([])
  })

  it('adds characters the player has no version of, if asked', () => {
    const unowned = (owned: string[], changes: Partial<typeof DEFAULT_SALVAGER_SESSION> = {}) => {
      const session = { ...DEFAULT_SALVAGER_SESSION, options: { ...DEFAULT_SALVAGE_OPTIONS, considerTopTier: true }, ...changes }
      const groups = groupCharacters(session, owned.map((id) => character(id as CharacterId)))
      return [...groups].filter(([, { group }]) => group === DemandGroup.UNOWNED).map(([id]) => id as string)
    }

    expect(unowned([], { options: { ...DEFAULT_SALVAGE_OPTIONS, considerTopTier: false } })).toEqual([])
    const all = unowned([])
    expect(all).toEqual(expect.arrayContaining([Acheron.id, '1217b1', '8010', Pela.id]))
    expect(all).not.toContain('1217')
    expect(all).not.toContain(ARLAN)
    // The unbuffed Huohuo and the other Elation Trailblazer count as the same characters
    expect(unowned(['1217', '8009'])).toEqual(all.filter((id) => id !== '1217b1' && id !== '8010'))
    expect(unowned([], { plannedCharacters: [Acheron.id] })).not.toContain(Acheron.id)
    expect(unowned([], { ignoredCharacters: [Acheron.id] })).not.toContain(Acheron.id)
  })

  it('turns the teams of older saves into characters in use and planned pulls', () => {
    const load = (saved: Partial<typeof DEFAULT_SALVAGER_SESSION>) => normalizeSalvagerSession(saved, () => true, (id) => id === Kafka.id)
    const teams = [[Kafka.id, Acheron.id, null, null]]
    expect(load({ teams })).toMatchObject({ teams, usedCharacters: [Kafka.id], plannedCharacters: [Acheron.id] })
    expect(load({ teams, usedCharacters: [] })).toMatchObject({ teams, usedCharacters: [], plannedCharacters: [] })
  })

  it('keeps a character on their first team', () => {
    const session = normalizeSalvagerSession({ usedCharacters: [], teams: [[Kafka.id, Pela.id], [Acheron.id, Kafka.id]] }, () => true, () => true)
    expect(session.teams).toEqual([[Kafka.id, Pela.id, null, null], [Acheron.id, null, null, null]])
  })

  it('drops settings that no longer exist', () => {
    const options = { strictness: -20, minChance: 0.2, rules: { copies: 5 } } as unknown as typeof DEFAULT_SALVAGE_OPTIONS
    expect(normalizeSalvagerSession({ options }, () => true, () => true).options).toEqual({
      ...DEFAULT_SALVAGE_OPTIONS,
      strictness: -1,
      rules: { ...DEFAULT_SALVAGE_OPTIONS.rules, copies: 5 },
    })
  })

  it('moves saves from the old limits to the new ones, but keeps limits the player chose', () => {
    const limits = (rules: Partial<KeepRules>, rulesVersion?: number) => {
      const options = { rules, rulesVersion } as typeof DEFAULT_SALVAGE_OPTIONS
      const { copies, future } = normalizeSalvagerSession({ options }, () => true, () => true).options.rules
      return [copies, future]
    }
    const { copies, future } = DEFAULT_SALVAGE_OPTIONS.rules
    expect(limits({ copies: 3, future: 30 })).toEqual([copies, future])
    expect(limits({ copies: 2, future: 40 })).toEqual([2, 40])
    expect(limits({ copies: 3, future: 30 }, RULES_VERSION)).toEqual([3, 30])
  })

  it('weighs characters by how they count', () => {
    const weights = (changes: Partial<typeof DEFAULT_SALVAGER_SESSION>) => {
      const session = { ...DEFAULT_SALVAGER_SESSION, usedCharacters: [Kafka.id], plannedCharacters: [Acheron.id], ...changes }
      const demands = buildSalvageDemands(session, characters, {}, (id) => scorer.getMeta(id), getScoringMetadata)
      return [Kafka.id, Acheron.id, Pela.id].map((id) => demands.find(({ characterId }) => characterId === id)?.weight)
    }
    expect(weights({})).toEqual([1, 0.5, 0])
    expect(weights({ priorityCharacters: [Kafka.id] })).toEqual([2, 0.5, 0])
    expect(weights({ options: { ...DEFAULT_SALVAGE_OPTIONS, farmForPlanned: false } })).toEqual([1, 0, 0])
  })

  it('collects equipped relics', () => {
    const [kafka] = buildSalvageDemands(DEFAULT_SALVAGER_SESSION, characters, { [relic.id]: relic }, (id) => scorer.getMeta(id), getScoringMetadata)
    expect(kafka.equipped).toEqual({ Head: relic })
  })
})

describe('build check', () => {
  const buildRelic = (id: string, part: Parts, set: string, value: number, atRisk = false): BuildRelic => ({
    id: id as Relic['id'],
    part,
    set,
    condensedStats: [[0, value]],
    atRisk,
  })
  // Adds up the stats, with a bonus for 4 pieces of set A
  const score: BuildScore = (build) => {
    const relics = Object.values(build)
    return relics.reduce((sum, relic) => sum + relic.condensedStats[0][1], 0) + (relics.filter((relic) => relic.set === 'A').length === 4 ? 100 : 0)
  }
  const cavern = [Parts.Head, Parts.Hands, Parts.Body, Parts.Feet]

  it('finds a full set even if every single swap looks worse', () => {
    const pool = cavern.flatMap((part) => [buildRelic(`a-${part}`, part, 'A', 10), buildRelic(`b-${part}`, part, 'B', 20)])
    const best = findBestBuild(pool, score)
    expect(best.score).toBe(140)
    expect(Object.values(best.build).every((relic) => relic.set === 'A')).toBe(true)
  })

  it('only needs relics the build loses more than the tolerance without', () => {
    const pool = cavern.map((part) => buildRelic(`kept-${part}`, part, 'B', 100))
    expect(findNeededRelics([...pool, buildRelic('slightly', Parts.Head, 'B', 104, true)], score)).toEqual([])
    const needed = findNeededRelics([...pool, buildRelic('slightly', Parts.Head, 'B', 104, true), buildRelic('much', Parts.Body, 'B', 200, true)], score)
    expect(needed.map(({ relicId }) => relicId)).toEqual(['much'])
    expect(needed[0].gain).toBeGreaterThan(0.2)
  })

  it('only ever moves relics to keep', () => {
    const results = [SalvageVerdict.SALVAGE, SalvageVerdict.REVIEW, SalvageVerdict.LEVEL].map((verdict, i): SalvageResult => ({
      relicId: `r${i}` as Relic['id'],
      verdict,
      reason: SalvageReason.WEAK,
      fits: [],
    }))
    const checked = applyBuildCheck(results, results.map(({ relicId }) => ({ relicId, characterId: Kafka.id, gain: 0.1 })))
    expect(checked.map(({ verdict }) => verdict)).toEqual([SalvageVerdict.KEEP, SalvageVerdict.KEEP, SalvageVerdict.LEVEL])
    expect(checked[0]).toMatchObject({ reason: SalvageReason.BUILD, characterId: Kafka.id, buildGain: 0.1 })
  })

  it('rescues the only relic of a character in use, with real damage', () => {
    const relics = [finished({ set: UNWANTED }), finished({ set: UNWANTED, substats: weak().substats })]
    const byId = Object.fromEntries(relics.map((relic) => [relic.id, relic]))
    const acheron = { id: Acheron.id, equipped: {}, builds: [], form: {} } as unknown as Character
    const gallagher = { ...acheron, id: '1301' as CharacterId }
    const session = { ...DEFAULT_SALVAGER_SESSION, usedCharacters: [Acheron.id, gallagher.id] }
    const { scenarios, unsupported } = prepareBuilds(session, [acheron, gallagher], byId)
    expect(unsupported).toEqual([gallagher.id])
    const loose = relics.map((relic) => ({ ...toStages(relic).maxed, atRisk: true }))
    // It has to survive the trip to the worker
    expect(checkBuilds(structuredClone({ scenarios, loose }))).toMatchObject([{ relicId: relics[0].id, characterId: Acheron.id }])
  })
})

describe('salvage checklist', () => {
  const entry = (ageIndex: number, betterThan: number, overrides: Partial<Relic> = {}, verdict = SalvageVerdict.SALVAGE) => {
    const relic = makeRelic({ ageIndex, ...overrides })
    const fits = [{ betterThan, chance: 0 }] as SalvageResult['fits']
    return { ...relic, result: { relicId: relic.id, verdict, reason: SalvageReason.WEAK, fits } }
  }

  it('lists the oldest first, and picks the weakest for a goal', () => {
    const entries = [entry(3, 0.1), entry(1, 0.4), entry(2, 0.2), entry(4, 0.45, { grade: 3 }), entry(0, 0.05, {}, SalvageVerdict.KEEP)]
    const ages = (goal: number | null) => getSalvageChecklist(entries, goal).map(({ ageIndex }) => ageIndex)
    expect(ages(null)).toEqual([1, 2, 3, 4])
    expect(ages(2)).toEqual([3, 4])
    expect(ages(99)).toEqual([1, 2, 3, 4])
  })

  it('finds the place of a relic in game, with a set filter if it is far down', () => {
    const relics = Array.from({ length: 12 }, (_, i) => makeRelic({ ageIndex: i, set: i % 2 ? WANTED : UNWANTED }))
    expect(getRelicPosition(relics[11], relics, 5, 2)).toEqual({ row: 1, column: 1, part: Parts.Head, set: null })
    expect(getRelicPosition(relics[4], relics, 5, 2)).toEqual({ row: 2, column: 3, part: Parts.Head, set: null })
    expect(getRelicPosition(relics[1], relics, 5, 2)).toEqual({ row: 2, column: 1, part: Parts.Head, set: WANTED })
  })
})
