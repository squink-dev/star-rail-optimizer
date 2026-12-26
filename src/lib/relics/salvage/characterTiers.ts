import { getPrydwenBuild } from 'lib/sets/recommendations/setPreferences'
import type { CharacterId } from 'types/character'

export const TIERS_UPDATED = '2026-12-23'

export enum Tier {
  T0 = 'T0',
  T0_5 = 'T0.5',
  T1 = 'T1',
  T1_5 = 'T1.5',
  T2 = 'T2',
  T3 = 'T3',
  T4 = 'T4',
  T5 = 'T5',
}

/** Relics are never kept for the lowest tier. */
export type JudgedTier = Exclude<Tier, Tier.T5>
export const JUDGED_TIERS: JudgedTier[] = [Tier.T0, Tier.T0_5, Tier.T1, Tier.T1_5, Tier.T2, Tier.T3, Tier.T4]

/**
 * The best tier each character gets in Memory of Chaos, Pure Fiction or Apocalyptic Shadow, by the name in their guide's address.
 * Read by hand from https://www.prydwen.gg/star-rail/tier-list, so update the lists and the date together.
 */
const TIER_LIST: Record<Tier, string> = {
  [Tier.T0]: 'acheron aha ashveil aventurine-waveflair blade-mortenax dan-heng-permansor-terrae evanescia himeko-nova huohuo hyacine march-7th-evernight '
    + 'pearl robin-summeretto silver-wolf-lv-999 sparxie trailblazer-elation tribbie yao-guang',
  [Tier.T0_5]: 'anaxa archer astra-yao black-swan castorice cyrene ellen firefly gilgamesh hysilens kafka lingsha rin-tohsaka ruan-mei saber sparkle '
    + 'the-dahlia trailblazer-remembrance welt',
  [Tier.T1]: 'aventurine cerydra cipher fu-xuan gallagher herta imbibitor-lunae jade luocha march-7th-swordmaster phainon robin silver-wolf sunday the-herta '
    + 'tingyun-fugue trailblazer-harmony',
  [Tier.T1_5]: 'aglaea asta boothill bronya feixiao jing-yuan mydei seele',
  [Tier.T2]: 'himeko jiaoqiu rappa tingyun',
  [Tier.T3]: 'argenti bailu blade jingliu lynx topaz yunli',
  [Tier.T4]: 'clara gepard moze pela serval',
  [Tier.T5]: 'arlan dan-heng dr-ratio guinaifen hanya hook luka march-7th misha natasha qingque sampo sushang trailblazer-destruction '
    + 'trailblazer-preservation xueyi yanqing yukong',
}

const tierBySlug = new Map(Object.entries(TIER_LIST).flatMap(([tier, slugs]) => slugs.split(' ').map((slug) => [slug, tier as Tier] as const)))

/** Undefined for characters newer than the list. */
export function getTier(id: CharacterId): Tier | undefined {
  return tierBySlug.get(guideOf(id))
}

/** Buffed versions and both Trailblazers share a guide, so they count as the same character. */
export function guideOf(id: CharacterId): string {
  return getPrydwenBuild(id)?.slug ?? id
}
