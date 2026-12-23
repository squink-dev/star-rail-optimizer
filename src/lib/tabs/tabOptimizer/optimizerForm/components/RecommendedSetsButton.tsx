import {
  Button,
  Flex,
  Menu,
} from '@mantine/core'
import {
  IconCheck,
  IconChevronDown,
} from '@tabler/icons-react'
import { Assets } from 'lib/rendering/assets'
import {
  hasCombos,
  toggleCombos,
  toggleValue,
  toRecommendedSetFilters,
  toTwoPieceCombos,
} from 'lib/sets/recommendations/recommendedSetFilters'
import {
  getPrydwenBuild,
  getSpecialistSets,
  resolveSetPreference,
  SetPreferenceSource,
} from 'lib/sets/recommendations/setPreferences'
import {
  type SetsOrnaments,
  type SetsRelics,
  setToId,
} from 'lib/sets/setConfigRegistry'
import { useGlobalStore } from 'lib/stores/app/appStore'
import { DEFAULT_SET_FILTERS } from 'lib/stores/optimizerForm/setFilterConversions'
import type { SetFilters } from 'lib/stores/optimizerForm/setFilterTypes'
import { useOptimizerRequestStore } from 'lib/stores/optimizerForm/useOptimizerRequestStore'
import { useOptimizerDisplayStore } from 'lib/stores/optimizerUI/useOptimizerDisplayStore'
import { getScoringMetadata } from 'lib/stores/scoring/scoringStore'
import classes from 'lib/tabs/tabOptimizer/optimizerForm/components/RecommendedSetsButton.module.css'
import {
  type ReactNode,
  useMemo,
} from 'react'
import { useTranslation } from 'react-i18next'

function updateSets(changes: Partial<SetFilters>) {
  const store = useOptimizerRequestStore.getState()
  store.setSetFilters({ ...store.setFilters, ...changes })
}

/** Fills the set filters with the sets recommended for the character. The menu switches single sets on and off. */
export function RecommendedSetsButton() {
  const { t } = useTranslation('optimizerTab', { keyPrefix: 'RecommendedSets' })
  const { t: tSets } = useTranslation('gameData', { keyPrefix: 'RelicSets' })
  const characterId = useOptimizerDisplayStore((s) => s.focusCharacterId)
  const overrides = useGlobalStore((s) => s.savedSession.relicSalvager.setPreferences)
  const filters = useOptimizerRequestStore((s) => s.setFilters)

  const recommendation = useMemo(
    () => characterId ? resolveSetPreference(characterId, getScoringMetadata(characterId), overrides) : null,
    [characterId, overrides],
  )

  if (!characterId || !recommendation || recommendation.source === SetPreferenceSource.NONE) {
    return <Button variant='default' disabled>{t(($) => $.NoneAvailable) /* No recommended sets for this character yet */}</Button>
  }

  const { sets } = recommendation
  const source = recommendation.source
  const prydwen = getPrydwenBuild(characterId)
  const specialist = getSpecialistSets(characterId)
  // Sets the user already added to their own list are shown there
  const specialistFourPiece = specialist.fourPiece.filter((set) => !sets.fourPiece.includes(set))
  const specialistTwoPiece = specialist.twoPiece.filter((set) => !sets.twoPiece.includes(set))
  const specialistOrnaments = specialist.ornaments.filter((set) => !sets.ornaments.includes(set))
  const hasSpecialist = specialistFourPiece.length + specialistTwoPiece.length + specialistOrnaments.length > 0

  function applyMainStats() {
    if (!prydwen) return
    const { setMainStats } = useOptimizerRequestStore.getState()
    const { mainBody, mainFeet, mainPlanarSphere, mainLinkRope } = prydwen.mainStats
    setMainStats('mainBody', mainBody)
    setMainStats('mainFeet', mainFeet)
    setMainStats('mainPlanarSphere', mainPlanarSphere)
    setMainStats('mainLinkRope', mainLinkRope)
  }

  const renderFourPiece = (set: SetsRelics) => (
    <SetItem
      key={set}
      sets={[set]}
      label={tSets(($) => $[setToId[set]].Name)}
      active={filters.fourPiece.includes(set)}
      onClick={() => updateSets({ fourPiece: toggleValue(filters.fourPiece, set) })}
    />
  )

  const renderOrnament = (set: SetsOrnaments) => (
    <SetItem
      key={set}
      sets={[set]}
      label={tSets(($) => $[setToId[set]].Name)}
      active={filters.ornaments.includes(set)}
      onClick={() => updateSets({ ornaments: toggleValue(filters.ornaments, set) })}
    />
  )

  function renderTwoPieceMix(twoPiece: SetsRelics[]) {
    if (!twoPiece.length) return null
    const combos = toTwoPieceCombos(twoPiece)
    return (
      <SetItem
        sets={twoPiece}
        label={t(($) => $.TwoPieceAny) /* Any two of these */}
        active={hasCombos(filters.twoPieceCombos, combos)}
        onClick={() => updateSets({ twoPieceCombos: toggleCombos(filters.twoPieceCombos, combos) })}
      />
    )
  }

  return (
    <Menu closeOnItemClick={false} position='bottom-start'>
      <Flex>
        <Button className={classes.apply} variant='default' onClick={() => updateSets(toRecommendedSetFilters(sets))}>
          {t(($) => $.Button) /* Recommended sets */}
        </Button>
        <Menu.Target>
          <Button className={classes.options} variant='default' aria-label={t(($) => $.OptionsLabel) /* Choose recommended sets */}>
            <IconChevronDown size={16} />
          </Button>
        </Menu.Target>
      </Flex>
      <Menu.Dropdown className={classes.dropdown}>
        {sets.fourPiece.length > 0 && <Menu.Label>{t(($) => $.FourPiece) /* 4-piece */}</Menu.Label>}
        {sets.fourPiece.map(renderFourPiece)}
        {sets.twoPiece.length > 0 && <Menu.Label>{t(($) => $.TwoPiece) /* 2-piece mix */}</Menu.Label>}
        {renderTwoPieceMix(sets.twoPiece)}
        {sets.ornaments.length > 0 && <Menu.Label>{t(($) => $.Ornaments) /* Planar ornaments */}</Menu.Label>}
        {sets.ornaments.map(renderOrnament)}
        {hasSpecialist && <Menu.Label>{t(($) => $.Specialist) /* Specialist sets, for certain teams */}</Menu.Label>}
        {specialistFourPiece.map(renderFourPiece)}
        {renderTwoPieceMix(specialistTwoPiece)}
        {specialistOrnaments.map(renderOrnament)}
        <Menu.Divider />
        {prydwen && <Menu.Item onClick={applyMainStats}>{t(($) => $.ApplyMainStats) /* Use the guide's main stats */}</Menu.Item>}
        <Menu.Item onClick={() => updateSets(DEFAULT_SET_FILTERS)}>{t(($) => $.Clear) /* Clear sets */}</Menu.Item>
        <Menu.Label className={classes.source}>{t(($) => $.Source[source], { date: prydwen?.updated ?? '' })}</Menu.Label>
      </Menu.Dropdown>
    </Menu>
  )
}

function SetItem({ sets, label, active, onClick }: {
  sets: (SetsRelics | SetsOrnaments)[],
  label: ReactNode,
  active: boolean,
  onClick: () => void,
}) {
  return (
    <Menu.Item
      role='menuitemcheckbox'
      aria-checked={active}
      onClick={onClick}
      rightSection={active ? <IconCheck size={16} /> : <span className={classes.unchecked} />}
    >
      <span className={classes.set}>
        <span className={classes.icons}>
          {sets.map((set) => <img key={set} src={Assets.getSetImage(set)} alt='' width={26} height={26} />)}
        </span>
        {label}
      </span>
    </Menu.Item>
  )
}
