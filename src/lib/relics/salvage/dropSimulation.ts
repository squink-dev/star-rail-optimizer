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
import { SetsOrnamentsNames } from 'lib/sets/setConfigRegistry'
import type {
  Relic,
  RelicEnhance,
  RelicId,
} from 'types/relic'

// 80% of 5★ relics start with 3 substats
const FOUR_LINE_CHANCE = 0.2

export const CAVERN_PARTS: Parts[] = [Parts.Head, Parts.Hands, Parts.Body, Parts.Feet]
export const PLANAR_PARTS: Parts[] = [Parts.PlanarSphere, Parts.LinkRope]

export type Random = () => number
export type SubstatLine = { stat: SubStats, value: number }

/** Repeatable random numbers (mulberry32), so the same inventory always gets the same advice. */
export function createRandom(seed: number): Random {
  let state = seed
  return () => {
    state = (state + 0x6D2B79F5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function rollValue(stat: SubStats, random: Random): number {
  const { low, mid, high } = SubStatValues[stat][5]
  return [low, mid, high][Math.floor(random() * 3)]
}

function pickWeighted<T>(options: T[], weight: (option: T) => number, random: Random): T {
  let pick = random() * options.reduce((sum, option) => sum + weight(option), 0)
  for (const option of options) {
    pick -= weight(option)
    if (pick < 0) return option
  }
  return options[options.length - 1]
}

function addLine(lines: SubstatLine[], main: MainStats, random: Random) {
  const pool = Constants.SubStats.filter((stat) => (stat as string) !== main && !lines.some((line) => line.stat === stat))
  const stat = pickWeighted(pool, substatLineWeight, random)
  lines.push({ stat, value: rollValue(stat, random) })
}

/** The substats of a 5★ relic at +15. */
export function rollFinishedSubstats(main: MainStats, random: Random): SubstatLine[] {
  const lines: SubstatLine[] = []
  while (lines.length < 4) addLine(lines, main, random)
  const upgrades = random() < FOUR_LINE_CHANCE ? 5 : 4
  for (let i = 0; i < upgrades; i++) upgradeLine(lines, random)
  return lines
}

function upgradeLine(lines: SubstatLine[], random: Random) {
  const line = lines[Math.floor(random() * lines.length)]
  line.value += rollValue(line.stat, random)
}

export function pickSlot(parts: Parts[], random: Random): { part: Parts, main: MainStats } {
  const part = pickWeighted(parts, probabilityOfCorrectSlot, random)
  return { part, main: pickWeighted(PartsMainStats[part] as MainStats[], (stat) => probabilityOfCorrectStat(part, stat), random) }
}

/** A +0 5★ relic from a domain that drops two sets. */
export function simulateDrop(id: string, sets: string[], random: Random): Relic {
  const { part, main } = pickSlot(isOrnamentSet(sets[0]) ? PLANAR_PARTS : CAVERN_PARTS, random)
  const lines: SubstatLine[] = []
  const known = random() < FOUR_LINE_CHANCE ? 4 : 3
  while (lines.length < known) addLine(lines, main, random)
  return {
    id: id as RelicId,
    set: sets[Math.floor(random() * sets.length)] as Relic['set'],
    part,
    grade: 5,
    enhance: 0,
    equippedBy: undefined,
    verified: true,
    ageIndex: 0,
    weightScore: 0,
    initialRolls: known,
    main: { stat: main, value: 0 },
    augmentedStats: {} as Relic['augmentedStats'],
    substats: lines,
    previewSubstats: [],
  }
}

function isOrnamentSet(set: string): boolean {
  return (SetsOrnamentsNames as string[]).includes(set)
}

/** Levels a relic the way the game does: every third level adds the missing substat or upgrades one. */
export function simulateLeveling(relic: Relic, level: number, random: Random): Relic {
  const substats = relic.substats.map(({ stat, value }) => ({ stat, value }))
  for (let next = Math.floor(relic.enhance / 3) * 3 + 3; next <= level; next += 3) {
    if (substats.length < 4) {
      addLine(substats, relic.main.stat, random)
    } else {
      upgradeLine(substats, random)
    }
  }
  return { ...relic, enhance: level as RelicEnhance, substats }
}
