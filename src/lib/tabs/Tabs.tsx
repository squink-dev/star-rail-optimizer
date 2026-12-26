import { usePageViewport } from 'lib/layout/usePageViewport'
import { useGlobalStore } from 'lib/stores/app/appStore'

import {
  TabVisibilityContext,
  type TabVisibilityValue,
} from 'lib/hooks/useTabVisibility'
import {
  AppPages,
  HashToPage,
  type PageHash,
} from 'lib/tabs/navigation/constants'
import { useHashNavigation } from 'lib/tabs/navigation/useHashNavigation'
import { workerPool } from 'lib/worker/workerPool'
import {
  type ComponentType,
  lazy,
  type ReactElement,
  startTransition,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import {
  ErrorBoundary,
  type FallbackProps,
} from 'react-error-boundary'
import { useShallow } from 'zustand/react/shallow'

const defaultErrorRender = ({ error }: FallbackProps) => <div>Something went wrong: {error instanceof Error ? error.message : String(error)}</div>

const PAGE_IMPORTS: Record<AppPages, () => Promise<ComponentType>> = {
  [AppPages.HOME]: () => import('lib/tabs/tabHome/HomeTab').then((m) => m.HomeTab),
  [AppPages.OPTIMIZER]: () => import('lib/tabs/tabOptimizer/OptimizerTab').then((m) => m.OptimizerTab),
  [AppPages.CHARACTERS]: () => import('lib/tabs/tabCharacters/CharacterTab').then((m) => m.CharacterTab),
  [AppPages.RELICS]: () => import('lib/tabs/tabRelics/RelicsTab').then((m) => m.RelicsTab),
  [AppPages.TEAMS]: () => import('lib/tabs/tabRoster/RosterTab').then((m) => m.RosterTab),
  [AppPages.SALVAGER]: () => import('lib/tabs/tabSalvager/SalvagerTab').then((m) => m.SalvagerTab),
  [AppPages.IMPORT]: () => import('lib/tabs/tabImport/ImportTab').then((m) => m.ImportTab),
  [AppPages.SHOWCASE]: () => import('lib/tabs/tabShowcase/ShowcaseTab').then((m) => m.ShowcaseTab),
  [AppPages.WARP]: () => import('lib/tabs/tabWarp/WarpCalculatorTab').then((m) => m.WarpCalculatorTab),
  [AppPages.BENCHMARKS]: () => import('lib/tabs/tabBenchmarks/BenchmarksTab').then((m) => m.BenchmarksTab),
  [AppPages.CALCULATORS]: () => import('lib/tabs/tabCalculators/CalculatorsTab').then((m) => m.CalculatorsTab),
  [AppPages.WEBGPU_TEST]: () => import('lib/tabs/tabWebgpu/WebgpuTab').then((m) => m.WebgpuTab),
  [AppPages.METADATA_TEST]: () => import('lib/tabs/tabMetadata/MetadataTab').then((m) => m.MetadataTab),
}

const PAGES = Object.keys(PAGE_IMPORTS) as AppPages[]

// One element per page, created once so a re-render of Tabs never re-renders the pages
const PAGE_ELEMENTS = Object.fromEntries(PAGES.map((page) => {
  const Page = lazy(() => PAGE_IMPORTS[page]().then((component) => ({ default: component })))
  return [page, <Page key={page} />]
})) as Record<AppPages, ReactElement>

/** Fetched while the browser is idle, so the first visit does not wait on the network. The pages themselves mount on that visit. */
const PRELOADED_PAGES = [AppPages.OPTIMIZER, AppPages.CHARACTERS, AppPages.RELICS, AppPages.TEAMS, AppPages.SALVAGER]
const PRELOAD_DELAY_MS = 1500

let optimizerInitialized = false

const Tabs = () => {
  const { activeKey, setActiveKey } = useGlobalStore(useShallow((s) => ({
    activeKey: s.activeKey,
    setActiveKey: s.setActiveKey,
  })))
  const prevKeyRef = useRef(activeKey)
  usePageViewport(activeKey)

  const setActivePage = useCallback((hash: string) => {
    const page: AppPages | undefined = HashToPage[hash as PageHash]
    if (page) {
      setActiveKey(page)
    }
  }, [setActiveKey])

  useHashNavigation(setActivePage)

  // Pages mount on their first visit, then stay mounted so they keep their state
  const [mountedTabs, setMountedTabs] = useState<Set<AppPages>>(() => new Set([activeKey]))

  // Keep the previous page visible while a page is being loaded for the first time
  const fallbackKeyRef = useRef<AppPages | null>(null)
  const newTabMounted = mountedTabs.has(activeKey)
  if (newTabMounted) {
    fallbackKeyRef.current = null
    prevKeyRef.current = activeKey
  } else if (activeKey !== prevKeyRef.current) {
    fallbackKeyRef.current = prevKeyRef.current
  }
  const fallbackKey = fallbackKeyRef.current

  // The transition lets React yield during a heavy first mount, so the previous page stays painted instead of freezing
  useEffect(() => {
    startTransition(() => {
      setMountedTabs((prev) => {
        if (prev.has(activeKey)) return prev
        return new Set(prev).add(activeKey)
      })
    })

    if (activeKey === AppPages.OPTIMIZER && !optimizerInitialized) {
      // Only start the workers when the optimizer is first opened
      optimizerInitialized = true
      workerPool.initialize()
    }
    window.scrollTo(0, 0)
  }, [activeKey])

  useEffect(() => {
    const timerId = setTimeout(() => {
      for (const page of PRELOADED_PAGES) void PAGE_IMPORTS[page]()
    }, PRELOAD_DELAY_MS)
    return () => clearTimeout(timerId)
  }, [])

  return (
    <div style={{ display: 'flex', width: '100%' }} data-active-tab={activeKey}>
      {PAGES.map((page) => (
        <TabRenderer key={page} activeKey={activeKey} fallbackKey={fallbackKey} tabKey={page}>
          {mountedTabs.has(page) ? PAGE_ELEMENTS[page] : null}
        </TabRenderer>
      ))}
    </div>
  )
}

export { Tabs }

function TabRenderer({ activeKey, fallbackKey, tabKey, children }: {
  activeKey: AppPages,
  fallbackKey: AppPages | null,
  tabKey: AppPages,
  children: ReactElement | null,
}) {
  const isActive = activeKey === tabKey
  const isFallback = fallbackKey === tabKey
  const prevActiveRef = useRef(isActive)
  const listenersRef = useRef(new Set<() => void>())
  const deactivationListenersRef = useRef(new Set<() => void>())
  const isActiveRef = useRef(isActive)

  // Always keep the ref in sync — gated listeners read this synchronously
  isActiveRef.current = isActive

  // STABLE context value — never changes identity, so useContext never
  // triggers consumer re-renders. Activation is signaled via listeners instead.
  const [contextValue] = useState<TabVisibilityValue>(() => ({
    isActiveRef,
    addActivationListener: (cb: () => void) => {
      listenersRef.current.add(cb)
      return () => {
        listenersRef.current.delete(cb)
      }
    },
    addDeactivationListener: (cb: () => void) => {
      deactivationListenersRef.current.add(cb)
      return () => {
        deactivationListenersRef.current.delete(cb)
      }
    },
  }))

  // Fire listeners in a macrotask so the browser paints the display toggle
  // first — rAF-timed callbacks would block the tab from appearing.
  if (isActive !== prevActiveRef.current) {
    const listeners = isActive ? listenersRef.current : deactivationListenersRef.current
    const wantActive = isActive
    setTimeout(() => {
      if (isActiveRef.current !== wantActive) return // rapid switch
      for (const listener of listeners) {
        try {
          listener()
        } catch (err) {
          console.error('TabRenderer: listener threw', err)
        }
      }
    }, 0)
  }
  prevActiveRef.current = isActive

  return (
    <ErrorBoundary fallbackRender={defaultErrorRender}>
      <TabVisibilityContext value={contextValue}>
        <div style={{ display: (isActive || isFallback) ? 'contents' : 'none' }} id={tabKey}>
          <Suspense fallback={null}>
            {children}
          </Suspense>
        </div>
      </TabVisibilityContext>
    </ErrorBoundary>
  )
}
