import { Parts } from 'lib/constants/constants'
import {
  PRYDWEN_BUILDS,
  type PrydwenBuild,
} from 'lib/sets/recommendations/prydwenBuilds'
import type {
  SetsOrnaments,
  SetsRelics,
} from 'lib/sets/setConfigRegistry'
import type { CharacterId } from 'types/character'
import type { ScoringMetadata } from 'types/metadata'
import type { Relic } from 'types/relic'

export type SetPreference = {
  fourPiece: SetsRelics[],
  twoPiece: SetsRelics[],
  ornaments: SetsOrnaments[],
}

const EMPTY_SET_PREFERENCE: SetPreference = { fourPiece: [], twoPiece: [], ornaments: [] }

export enum SetPreferenceSource {
  USER = 'USER',
  PRYDWEN = 'PRYDWEN',
  OPTIMIZER = 'OPTIMIZER',
  NONE = 'NONE',
}

export const WANTED_SET_FACTOR = 1
export const TWO_PIECE_SET_FACTOR = 0.85
export const OFF_SET_FACTOR = 0.5

export function isOrnamentPart(part: Parts): boolean {
  return part === Parts.PlanarSphere || part === Parts.LinkRope
}

/** Set lists already in the optimizer: [A, A] is a 4-piece, anything else a mix of 2-pieces. */
function optimizerSets(metadata: ScoringMetadata): SetPreference {
  const fourPiece = new Set<SetsRelics>()
  const twoPiece = new Set<SetsRelics>()
  const ornaments = new Set<SetsOrnaments>()

  for (const simulation of [metadata.simulation, metadata.supportSimulation, metadata.healSimulation, metadata.shieldSimulation]) {
    if (!simulation) continue
    for (const sets of simulation.relicSets) {
      if (sets.every((set) => set === sets[0])) {
        fourPiece.add(sets[0])
      } else {
        sets.forEach((set) => twoPiece.add(set))
      }
    }
    simulation.ornamentSets.forEach((set) => ornaments.add(set))
  }

  return { fourPiece: [...fourPiece], twoPiece: [...twoPiece], ornaments: [...ornaments] }
}

export function getPrydwenBuild(id: CharacterId): PrydwenBuild | undefined {
  return PRYDWEN_BUILDS[id] ?? PRYDWEN_BUILDS[id.slice(0, 4) as CharacterId]
}

/** Sets that only suit certain teams. They are offered as options, but are not part of the default. */
export function getSpecialistSets(id: CharacterId): SetPreference {
  return getPrydwenBuild(id)?.specialist ?? EMPTY_SET_PREFERENCE
}

export function getDefaultSetPreference(id: CharacterId, metadata: ScoringMetadata): { sets: SetPreference, source: SetPreferenceSource } {
  const prydwen = getPrydwenBuild(id)
  if (prydwen) {
    const { fourPiece, twoPiece, ornaments } = prydwen
    return { sets: { fourPiece, twoPiece, ornaments }, source: SetPreferenceSource.PRYDWEN }
  }

  const sets = optimizerSets(metadata)
  const empty = !sets.fourPiece.length && !sets.twoPiece.length && !sets.ornaments.length
  return { sets, source: empty ? SetPreferenceSource.NONE : SetPreferenceSource.OPTIMIZER }
}

export function resolveSetPreference(
  id: CharacterId,
  metadata: ScoringMetadata,
  overrides: Partial<Record<CharacterId, SetPreference>>,
): { sets: SetPreference, source: SetPreferenceSource } {
  const override = overrides[id]
  return override ? { sets: override, source: SetPreferenceSource.USER } : getDefaultSetPreference(id, metadata)
}

/** How much of a relic's potential counts for a character, given its set. No list means every set is fine. */
export function getSetFactor(relic: Pick<Relic, 'part' | 'set'>, sets: SetPreference): number {
  if (isOrnamentPart(relic.part)) {
    if (!sets.ornaments.length) return WANTED_SET_FACTOR
    return sets.ornaments.includes(relic.set as SetsOrnaments) ? WANTED_SET_FACTOR : OFF_SET_FACTOR
  }

  const set = relic.set as SetsRelics
  if (!sets.fourPiece.length && !sets.twoPiece.length) return WANTED_SET_FACTOR
  if (sets.fourPiece.includes(set)) return WANTED_SET_FACTOR
  if (sets.twoPiece.includes(set)) {
    // Without a 4-piece option the 2-piece mix is the best build
    return sets.fourPiece.length ? TWO_PIECE_SET_FACTOR : WANTED_SET_FACTOR
  }
  return OFF_SET_FACTOR
}
