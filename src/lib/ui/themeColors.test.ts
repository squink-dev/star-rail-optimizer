import {
  DEFAULT_SEED,
  deriveCustomLayers,
  deriveDarkPalette,
  derivePrimaryPalette,
} from 'lib/ui/themeColors'
import {
  describe,
  expect,
  it,
} from 'vitest'

describe('deriveDarkPalette', () => {
  it('produces a 10-element tuple of hex colors', () => {
    const palette = deriveDarkPalette()
    expect(palette).toHaveLength(10)
    palette.forEach((hex) => expect(hex).toMatch(/^#[0-9a-f]{6}$/))
  })

  it('gives inputs, the body and the recessed layer different surfaces', () => {
    const palette = deriveDarkPalette()
    expect(new Set([palette[6], palette[7], palette[8]]).size).toBe(3)
  })

  it('deriveCustomLayers produces distinct panel and card layers', () => {
    const layers = deriveCustomLayers()
    expect(layers.layer1).toMatch(/^#[0-9a-f]{6}$/)
    expect(layers.layer2).toMatch(/^#[0-9a-f]{6}$/)
    expect(layers.layer1).not.toBe(layers.layer2)
  })
})

describe('derivePrimaryPalette', () => {
  it('produces 10-element tuple from seed hex', () => {
    const palette = derivePrimaryPalette(DEFAULT_SEED)
    expect(palette).toHaveLength(10)
    palette.forEach((hex) => expect(hex).toMatch(/^#[0-9a-f]{6}$/i))
  })

  it('primary-5 matches the seed color', () => {
    expect(derivePrimaryPalette(DEFAULT_SEED)[5].toLowerCase()).toBe(DEFAULT_SEED.toLowerCase())
  })

  it('clamps very light seeds', () => {
    expect(derivePrimaryPalette('#AACCFF')[5].toLowerCase()).not.toBe('#aaccff')
  })
})
