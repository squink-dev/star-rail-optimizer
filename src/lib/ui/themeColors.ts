import { type MantineColorsTuple } from '@mantine/core'
import chroma from 'chroma-js'

// Gold, as the game uses it: only for what is selected, active or worth looking at.
export const DEFAULT_SEED = '#D9B878'

// Dark palette aligned with Mantine's semantic expectations:
// dark-0 = text, dark-1 = dimmed, dark-2 = placeholder,
// dark-4 = borders, dark-5 = hover, dark-6 = component bg, dark-7 = body
const DARK_TEXT_SHADES = ['#d9d6cf', '#abacb6', '#8f919d', '#6f7281']
const DARK_SURFACE_OFFSETS = [0.20, 0.12, 0.08, 0, -0.02, -0.04]

const PRIMARY_LIGHTNESS = [0.94, 0.88, 0.80, 0.73, 0.62, 0, 0.50, 0.40, 0.28, 0.18]
const PRIMARY_MAX_LIGHTNESS = 0.66

// Surfaces are a fixed night navy, not derived from the accent, so a gold accent does not turn the panels brown.
const SURFACE_HUE = 226
const SURFACE_SATURATION = 0.24
const SURFACE_BASE_LIGHTNESS = 0.10

// Custom layer offsets: 0-2 are the page, panel and card surfaces, then wider steps
const LAYER_OFFSETS = [0, 0.03, 0.065, 0.13, 0.24, 0.36, 0.48, 0.60, 0.72]

function surface(lightnessOffset: number): string {
  return chroma.hsl(SURFACE_HUE, SURFACE_SATURATION, SURFACE_BASE_LIGHTNESS + lightnessOffset).hex()
}

export function deriveDarkPalette(): MantineColorsTuple {
  return [...DARK_TEXT_SHADES, ...DARK_SURFACE_OFFSETS.map(surface)] as unknown as MantineColorsTuple
}

export function derivePrimaryPalette(seed: string): MantineColorsTuple {
  const [h, s, l] = chroma(seed).hsl()
  const lightness = [...PRIMARY_LIGHTNESS]
  lightness[5] = Math.min(l, PRIMARY_MAX_LIGHTNESS)
  return lightness.map((pl) => chroma.hsl(h, s, pl).hex()) as unknown as MantineColorsTuple
}

export type CustomLayers = Record<`layer${number}`, string>

export function deriveCustomLayers(): CustomLayers {
  const layers: CustomLayers = {}
  LAYER_OFFSETS.forEach((offset, i) => {
    layers[`layer${i}`] = surface(offset)
  })
  return layers
}
