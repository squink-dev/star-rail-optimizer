import { TabVisibilityContext } from 'lib/hooks/useTabVisibility'
import {
  applyBuildCheck,
  type NeededRelic,
} from 'lib/relics/salvage/buildCheck'
import { prepareBuildCheck } from 'lib/relics/salvage/buildScenarios'
import { getExceptionalTargets } from 'lib/relics/salvage/evaluateSalvage'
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
  cancelBuildCheck,
  checkBuildsAsync,
} from 'lib/worker/buildCheckWorkerRunner'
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

export enum BuildCheckStatus {
  OFF,
  RUNNING,
  DONE,
  FAILED,
}

export type SalvageState = {
  output: SalvageWorkerOutput | null,
  failed: boolean,
  buildCheck: BuildCheckStatus,
  // Characters in use without a damage or support model
  uncheckedCharacters: CharacterId[],
}

const INITIAL_STATE: SalvageState = { output: null, failed: false, buildCheck: BuildCheckStatus.OFF, uncheckedCharacters: [] }

/** Re-evaluates whenever relics, characters, weights or settings change, but only while the tab is open. */
export function useSalvageResults(): SalvageState {
  const relics = useRelicStore((s) => s.relics)
  const characters = useCharacterStore((s) => s.characters)
  const scoringVersion = useScoringStore((s) => s.scoringVersion)
  const session = useSalvagerSession()
  const { isActiveRef, addActivationListener } = useContext(TabVisibilityContext)
  const [state, setState] = useState<SalvageState>(INITIAL_STATE)

  useEffect(() => {
    let cancelled = false
    let started = false
    let timer: ReturnType<typeof setTimeout>

    function run() {
      if (started) return
      started = true
      timer = setTimeout(() => {
        const scorer = new RelicScorer()
        const { relicsById } = useRelicStore.getState()

        async function check(output: SalvageWorkerOutput) {
          if (!session.options.checkBuilds) {
            setState({ output, failed: false, buildCheck: BuildCheckStatus.OFF, uncheckedCharacters: [] })
            return
          }
          let needed: NeededRelic[] | null
          let uncheckedCharacters: CharacterId[]
          setState((state) => ({ ...state, output: state.output ?? output, buildCheck: BuildCheckStatus.RUNNING }))
          try {
            const { input, unsupported } = prepareBuildCheck(session, characters, relicsById, output.results)
            uncheckedCharacters = unsupported
            needed = await checkBuildsAsync(input)
          } catch (error) {
            console.warn('Build check failed', error)
            if (!cancelled) setState({ output, failed: false, buildCheck: BuildCheckStatus.FAILED, uncheckedCharacters: [] })
            return
          }
          if (cancelled || !needed) return
          const results = applyBuildCheck(output.results, needed)
          setState({ output: { ...output, results }, failed: false, buildCheck: BuildCheckStatus.DONE, uncheckedCharacters })
        }

        evaluateSalvageAsync({
          relics,
          demands: buildSalvageDemands(session, characters, relicsById, (id) => scorer.getMeta(id), getScoringMetadata),
          exceptional: getExceptionalTargets(
            Object.keys(getGameMetadata().characters) as CharacterId[],
            (id) => scorer.getMeta(id),
            session.options.fit,
          ),
          keptRelicIds: session.keptRelicIds,
          savedBuildRelicIds: savedBuildRelicIds(characters),
          options: session.options,
        }).then((output) => {
          if (!cancelled && output) return check(output)
        }).catch((error) => {
          console.warn('Salvage evaluation failed', error)
          if (!cancelled) setState({ ...INITIAL_STATE, failed: true })
        })
      }, DEBOUNCE_MS)
    }

    if (isActiveRef.current) run()
    const unsubscribe = addActivationListener(run)
    return () => {
      cancelled = true
      clearTimeout(timer)
      cancelBuildCheck()
      unsubscribe()
    }
  }, [relics, characters, scoringVersion, session, isActiveRef, addActivationListener])

  return state
}
