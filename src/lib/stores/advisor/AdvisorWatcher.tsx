import {
  Button,
  Flex,
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { prepareAdvisor } from 'lib/relics/salvage/prepareAdvisor'
import type { LoadoutSuggestion } from 'lib/relics/salvage/salvageTypes'
import {
  AdvisorStatus,
  useAdvisorStore,
} from 'lib/stores/advisor/advisorStore'
import { useGlobalStore } from 'lib/stores/app/appStore'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import { useOptimizerDisplayStore } from 'lib/stores/optimizerUI/useOptimizerDisplayStore'
import { useRelicStore } from 'lib/stores/relic/relicStore'
import { useScoringStore } from 'lib/stores/scoring/scoringStore'
import { AppPages } from 'lib/tabs/navigation/constants'
import { navigateTo } from 'lib/tabs/navigation/utils'
import {
  adviseAsync,
  cancelAdvice,
} from 'lib/worker/advisorWorkerRunner'
import {
  useEffect,
  useRef,
} from 'react'
import { useTranslation } from 'react-i18next'
import { useShallow } from 'zustand/react/shallow'

// The pages that show advice should feel instant. Elsewhere it can wait until the player pauses
const DEBOUNCE_MS = 150
const BACKGROUND_DEBOUNCE_MS = 1500
const TOAST_MS = 12000

/** Works out new advice in the background whenever relics, characters or settings change, whichever page is open. */
export function AdvisorWatcher() {
  const { t } = useTranslation('rosterTab', { keyPrefix: 'Toast' })
  const relics = useRelicStore((s) => s.relics)
  const characters = useCharacterStore((s) => s.characters)
  const scoringVersion = useScoringStore((s) => s.scoringVersion)
  // Ticking off salvaged relics and the like changes the session too, but not the advice
  const settings = useGlobalStore(useShallow(({ savedSession: { relicSalvager: session } }) => ({
    usedCharacters: session.usedCharacters,
    teams: session.teams,
    plannedCharacters: session.plannedCharacters,
    ignoredCharacters: session.ignoredCharacters,
    priorityCharacters: session.priorityCharacters,
    setPreferences: session.setPreferences,
    keptRelicIds: session.keptRelicIds,
    options: session.options,
  })))
  const optimizing = useOptimizerDisplayStore((s) => s.optimizationInProgress)
  // Null until the first advice after opening the app, which only shows as a badge
  const seen = useRef<Set<string> | null>(null)

  useEffect(() => {
    const canAdvise = relics.length > 0 && (characters.length > 0 || settings.plannedCharacters.length > 0)
    if (!canAdvise) {
      useAdvisorStore.setState({ status: AdvisorStatus.IDLE, output: null, unsupported: [] })
      return
    }
    // The optimizer needs the processor more
    if (optimizing) return

    let cancelled = false
    const { activeKey } = useGlobalStore.getState()
    const isWatching = activeKey === AppPages.SALVAGER || activeKey === AppPages.TEAMS
    useAdvisorStore.setState({ status: AdvisorStatus.RUNNING })

    async function run() {
      try {
        const { relicSalvager } = useGlobalStore.getState().savedSession
        const { input, unsupported } = prepareAdvisor({ ...relicSalvager, ...settings }, characters, relics)
        const output = await adviseAsync(input)
        if (cancelled || !output) return
        useAdvisorStore.setState({ status: AdvisorStatus.READY, output, unsupported })
        announce(output.loadouts)
      } catch (error) {
        console.warn('Relic advice failed', error)
        if (!cancelled) useAdvisorStore.setState({ status: AdvisorStatus.FAILED })
      }
    }

    function announce(loadouts: LoadoutSuggestion[]) {
      const keys = loadouts.map(suggestionKey)
      const isNew = seen.current != null && keys.some((key) => !seen.current!.has(key))
      seen.current = new Set(keys)
      if (!isNew || useGlobalStore.getState().activeKey === AppPages.TEAMS) return
      const id = 'relic-upgrades'
      notifications.hide(id)
      notifications.show({
        id,
        title: t(($) => $.Title), /* Better relics available */
        message: (
          <Flex align='center' justify='space-between' gap={12}>
            {t(($) => $.Message, { count: loadouts.length })}
            <Button
              size='compact-sm'
              variant='default'
              onClick={() => {
                notifications.hide(id)
                navigateTo(AppPages.TEAMS)
              }}
            >
              {t(($) => $.View) /* View */}
            </Button>
          </Flex>
        ),
        autoClose: TOAST_MS,
      })
    }

    const timer = setTimeout(() => void run(), isWatching ? DEBOUNCE_MS : BACKGROUND_DEBOUNCE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
      cancelAdvice()
    }
  }, [relics, characters, scoringVersion, settings, optimizing, t])

  return null
}

function suggestionKey({ characterId, changes }: LoadoutSuggestion): string {
  return [characterId, ...changes.map(({ to }) => to)].join('|')
}
