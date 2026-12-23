import { useMantineTheme } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import classes from 'lib/layout/layout.module.css'
import { MobileNavigation } from 'lib/layout/MobileNavigation'
import { navigationGroups } from 'lib/layout/navigationItems'
import { RosterStrip } from 'lib/layout/RosterStrip'
import { useGlobalStore } from 'lib/stores/app/appStore'
import { AppPages } from 'lib/tabs/navigation/constants'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

export function LayoutHeader() {
  // Same boundary as the CSS ($mantine-breakpoint-sm), which hides the rail below it.
  const { breakpoints } = useMantineTheme()
  const mobile = useMediaQuery(`(max-width: ${breakpoints.sm})`, undefined, { getInitialValueInEffect: false })
  const { t } = useTranslation('sidebar')
  const activeKey = useGlobalStore((s) => s.activeKey)
  const title = useMemo(
    () => navigationGroups(t).flatMap((group) => group.items).find((item) => item.key === activeKey)?.label,
    [t, activeKey],
  )

  // Home opens with its own heading over the art
  if (!mobile && activeKey === AppPages.HOME) return null

  return (
    <header className={classes.header}>
      {mobile && <MobileNavigation />}
      <h1 className={classes.title}>{title}</h1>
      <RosterStrip />
    </header>
  )
}
