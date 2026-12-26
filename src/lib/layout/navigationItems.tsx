import {
  IconAdjustmentsHorizontal,
  IconCalculator,
  IconChartBar,
  IconHelp,
  IconHexagon,
  IconHome,
  IconId,
  IconRecycle,
  IconSettings,
  IconTicket,
  IconUpload,
  IconUsers,
  IconUsersGroup,
} from '@tabler/icons-react'
import type { TFunction } from 'i18next'
import {
  OpenCloseIDs,
  setOpen,
} from 'lib/hooks/useOpenClose'
import { AppPages } from 'lib/tabs/navigation/constants'
import { navigateTo } from 'lib/tabs/navigation/utils'
import type { ReactNode } from 'react'

const ICON_SIZE = 21
const ICON_STROKE = 1.6

export type NavItem = {
  key: string,
  label: string,
  icon: ReactNode,
  onClick: () => void,
}

export type NavGroup = {
  key: string,
  label: string,
  items: NavItem[],
}

type Icon = typeof IconHome

function page(key: AppPages, label: string, PageIcon: Icon): NavItem {
  return { key, label, icon: <PageIcon size={ICON_SIZE} stroke={ICON_STROKE} />, onClick: () => navigateTo(key) }
}

function drawer(key: OpenCloseIDs, label: string, DrawerIcon: Icon): NavItem {
  return { key, label, icon: <DrawerIcon size={ICON_SIZE} stroke={ICON_STROKE} />, onClick: () => setOpen(key) }
}

export function navigationGroups(t: TFunction<'sidebar'>): NavGroup[] {
  return [
    {
      key: 'build',
      label: t(($) => $.Groups.Build), /* Build */
      items: [
        page(AppPages.HOME, t(($) => $.Pages.Home), IconHome),
        page(AppPages.OPTIMIZER, t(($) => $.Pages.Optimizer), IconAdjustmentsHorizontal),
        page(AppPages.CHARACTERS, t(($) => $.Pages.Characters), IconUsers),
        page(AppPages.RELICS, t(($) => $.Pages.Relics), IconHexagon),
        page(AppPages.TEAMS, t(($) => $.Pages.Teams), IconUsersGroup),
        page(AppPages.SALVAGER, t(($) => $.Pages.Salvager), IconRecycle),
      ],
    },
    {
      key: 'tools',
      label: t(($) => $.Groups.Tools), /* Tools */
      items: [
        page(AppPages.SHOWCASE, t(($) => $.Pages.Showcase), IconId),
        page(AppPages.BENCHMARKS, t(($) => $.Pages.Benchmarks), IconChartBar),
        page(AppPages.CALCULATORS, t(($) => $.Pages.Calculators), IconCalculator),
        page(AppPages.WARP, t(($) => $.Pages.Warp), IconTicket),
      ],
    },
    {
      key: 'data',
      label: t(($) => $.Groups.Data), /* Data and settings */
      items: [
        page(AppPages.IMPORT, t(($) => $.Pages.Import), IconUpload),
        drawer(OpenCloseIDs.SETTINGS_DRAWER, t(($) => $.Pages.Settings), IconSettings),
        drawer(OpenCloseIDs.GETTING_STARTED_DRAWER, t(($) => $.Pages.Help), IconHelp),
      ],
    },
  ]
}
