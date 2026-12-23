import {
  Parts,
  PartsMainStats,
} from 'lib/constants/constants'
import { PRYDWEN_BUILDS } from 'lib/sets/recommendations/prydwenBuilds'
import {
  toRecommendedSetFilters,
  toTwoPieceCombos,
} from 'lib/sets/recommendations/recommendedSetFilters'
import {
  SetsOrnamentsNames,
  type SetsRelics,
  SetsRelicsNames,
} from 'lib/sets/setConfigRegistry'
import { getGameMetadata } from 'lib/state/gameMetadata'
import { Metadata } from 'lib/state/metadataInitializer'
import { expandSetFilters } from 'lib/stores/optimizerForm/setFilterConversions'
import {
  describe,
  expect,
  it,
} from 'vitest'

Metadata.initialize()

const [A, B, C] = SetsRelicsNames as SetsRelics[]

describe('recommended set filters', () => {
  it('pairs every 2-piece set once', () => {
    expect(expandSetFilters({ fourPiece: [], twoPieceCombos: toTwoPieceCombos([A, B, C]), ornaments: [] }).relicSets)
      .toEqual([['2 + 2 Piece', A, B], ['2 + 2 Piece', A, C], ['2 + 2 Piece', B, C]])
  })

  it('lets a lone 2-piece set pair with anything', () => {
    expect(expandSetFilters({ fourPiece: [], twoPieceCombos: toTwoPieceCombos([A]), ornaments: [] }).relicSets).toEqual([['2 + Any', A]])
  })

  it('falls back to the 2-piece mix only without a 4-piece', () => {
    expect(toRecommendedSetFilters({ fourPiece: [A], twoPiece: [B, C], ornaments: [] }).twoPieceCombos).toEqual([])
    expect(toRecommendedSetFilters({ fourPiece: [], twoPiece: [B, C], ornaments: [] }).twoPieceCombos).toHaveLength(1)
  })
})

describe('Prydwen builds', () => {
  it('covers every character with sets and stats that exist', () => {
    const ids = new Set(Object.keys(getGameMetadata().characters).map((id) => id.slice(0, 4)))
    const missing = [...ids].filter((id) => !(id in PRYDWEN_BUILDS))
    expect(missing).toEqual([])

    for (const build of Object.values(PRYDWEN_BUILDS)) {
      expect(build.fourPiece.length + build.twoPiece.length, build.slug).toBeGreaterThan(0)
      expect(build.ornaments.length, build.slug).toBeGreaterThan(0)
      for (const set of [...build.fourPiece, ...build.twoPiece]) expect(SetsRelicsNames, build.slug).toContain(set)
      for (const set of build.ornaments) expect(SetsOrnamentsNames, build.slug).toContain(set)
      const { mainBody, mainFeet, mainPlanarSphere, mainLinkRope } = build.mainStats
      for (const stat of mainBody) expect(PartsMainStats[Parts.Body], build.slug).toContain(stat)
      for (const stat of mainFeet) expect(PartsMainStats[Parts.Feet], build.slug).toContain(stat)
      for (const stat of mainPlanarSphere) expect(PartsMainStats[Parts.PlanarSphere], build.slug).toContain(stat)
      for (const stat of mainLinkRope) expect(PartsMainStats[Parts.LinkRope], build.slug).toContain(stat)
    }
  })
})
