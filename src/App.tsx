import { MantineProvider } from '@mantine/core'
import { ModalsProvider } from '@mantine/modals'
import { Notifications } from '@mantine/notifications'
import { ConfirmModalProvider } from 'lib/interactions/confirmModal'
import layoutClasses from 'lib/layout/layout.module.css'
import { LayoutHeader } from 'lib/layout/LayoutHeader'
import { NavigationRail } from 'lib/layout/NavigationRail'
import { SceneBackdrop } from 'lib/layout/SceneBackdrop'
import { GlobalModals } from 'lib/overlays/GlobalModals'
import { Gradient } from 'lib/rendering/gradient'
import { AdvisorWatcher } from 'lib/stores/advisor/AdvisorWatcher'
import { useThemeStore } from 'lib/stores/themeStore'
import {
  ScannerWebsocket,
  useScannerState,
} from 'lib/tabs/tabImport/ScannerWebsocketClient'
import { Tabs } from 'lib/tabs/Tabs'
import {
  createMantineTheme,
  themeResolver,
} from 'lib/ui/theme'

import {
  useEffect,
  useMemo,
} from 'react'

// Initial gradient setup before first render
{
  const initTheme = createMantineTheme(useThemeStore.getState().seedColor)
  Gradient.setTheme(initTheme.colors!.dark![6], initTheme.colors!.primary![7])
}

export function App() {
  const seedColor = useThemeStore((s) => s.seedColor)
  const mantineTheme = useMemo(() => createMantineTheme(seedColor), [seedColor])

  useEffect(() => {
    Gradient.setTheme(mantineTheme.colors!.dark![6], mantineTheme.colors!.primary![7])
  }, [mantineTheme])

  return (
    <MantineProvider theme={mantineTheme} cssVariablesResolver={themeResolver} defaultColorScheme='dark'>
      <ModalsProvider>
        <Notifications position='top-right' />
        <ConfirmModalProvider>
          <div className={layoutClasses.app}>
            <SceneBackdrop />
            <NavigationRail />
            <LayoutHeader />
            <main className={layoutClasses.pageContent}>
              <Tabs />
            </main>
          </div>
          <GlobalModals />
          <LiveScanner />
          <AdvisorWatcher />
        </ConfirmModalProvider>
      </ModalsProvider>
    </MantineProvider>
  )
}

/** Live import keeps running whichever page is open */
function LiveScanner() {
  const ingest = useScannerState((s) => s.ingest)
  return ingest ? <ScannerWebsocket /> : null
}
