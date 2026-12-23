import { TabVisibilityContext } from 'lib/hooks/useTabVisibility'
import {
  buildSalvageDemands,
  savedBuildRelicIds,
} from 'lib/relics/salvage/salvageDemands'
import { RelicScorer } from 'lib/relics/scoring/relicScorer'
import { getGameMetadata } from 'lib/state/gameMetadata'
import { useCharacterStore } from 'lib/stores/character/characterStore'
import { useRelicStore } from 'lib/stores/relic/relicStore'
import {
  getScoringMetadata,
  useScoringStore,
} from 'lib/stores/scoring/scoringStore'
import { useSalvagerSession } from 'lib/tabs/tabSalvager/salvagerController'
import {
  evaluateSalvageAsync,
  type SalvageWorkerOutput,
} from 'lib/worker/salvageWorkerRunner'
import {
  useContext,
  useEffect,
  useState,
} from 'react'
import type { CharacterId } from 'types/character'

// Long enough to skip the in-between values of a dragged slider
const DEBOUNCE_MS = 150

export type SalvageState = {
  output: SalvageWorkerOutput | null,
  failed: boolean,
}

/** Re-evaluates whenever relics, characters, weights or settings change, but only while the tab is open. */
export function useSalvageResults(): SalvageState {
  const relics = useRelicStore((s) => s.relics)
  const characters = useCharacterStore((s) => s.characters)
  const scoringVersion = useScoringStore((s) => s.scoringVersion)
  const session = useSalvagerSession()
  const { isActiveRef, addActivationListener } = useContext(TabVisibilityContext)
  const [state, setState] = useState<SalvageState>({ output: null, failed: false })

  useEffect(() => {
    let cancelled = false
    let started = false
    let timer: ReturnType<typeof setTimeout>

    function run() {
      if (started) return
      started = true
      timer = setTimeout(() => {
        const scorer = new RelicScorer()
        evaluateSalvageAsync({
          relics,
          demands: buildSalvageDemands(session, characters, useRelicStore.getState().relicsById, (id) => scorer.getMeta(id), getScoringMetadata),
          allMetadata: (Object.keys(getGameMetadata().characters) as CharacterId[]).map((id) => scorer.getMeta(id)),
          keptRelicIds: session.keptRelicIds,
          savedBuildRelicIds: savedBuildRelicIds(characters),
          options: session.options,
        }).then((output) => {
          if (!cancelled && output) setState({ output, failed: false })
        }).catch((error) => {
          console.warn('Salvage evaluation failed', error)
          if (!cancelled) setState({ output: null, failed: true })
        })
      }, DEBOUNCE_MS)
    }

    if (isActiveRef.current) run()
    const unsubscribe = addActivationListener(run)
    return () => {
      cancelled = true
      clearTimeout(timer)
      unsubscribe()
    }
  }, [relics, characters, scoringVersion, session, isActiveRef, addActivationListener])

  return state
}
