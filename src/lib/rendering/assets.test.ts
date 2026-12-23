import { Assets } from 'lib/rendering/assets'
import {
  SetsOrnamentsNames,
  SetsRelicsNames,
} from 'lib/sets/setConfigRegistry'
import {
  expect,
  it,
} from 'vitest'

const ICON_FILES = Object.keys(import.meta.glob('/public/assets/icon/relic/*.webp')).map((path) => path.split('/').pop())

it('has an icon file for every relic and ornament set', () => {
  const missing = [...SetsRelicsNames, ...SetsOrnamentsNames].filter((set) => {
    return !ICON_FILES.includes(Assets.getSetImage(set, undefined, true).split('/').pop())
  })
  expect(missing).toEqual([])
})
