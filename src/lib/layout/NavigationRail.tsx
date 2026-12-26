import { UnstyledButton } from '@mantine/core'
import { navigationGroups } from 'lib/layout/navigationItems'
import classes from 'lib/layout/NavigationRail.module.css'
import { useAdvisorStore } from 'lib/stores/advisor/advisorStore'
import { useGlobalStore } from 'lib/stores/app/appStore'
import { AppPages } from 'lib/tabs/navigation/constants'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

export function NavigationRail() {
  const { t } = useTranslation('sidebar')
  const activeKey = useGlobalStore((s) => s.activeKey)
  const upgrades = useAdvisorStore((s) => s.output?.loadouts.length ?? 0)
  const groups = useMemo(() => navigationGroups(t), [t])

  return (
    <nav className={classes.rail} aria-label={t(($) => $.Navigation)}>
      {groups.map((group) => (
        <div key={group.key} className={classes.group} role='group' aria-label={group.label}>
          {group.items.map((item) => (
            <UnstyledButton
              key={item.key}
              className={classes.item}
              aria-current={item.key === activeKey ? 'page' : undefined}
              onClick={item.onClick}
            >
              <span className={classes.icon}>
                {item.icon}
                {item.key === AppPages.TEAMS && upgrades > 0 && (
                  <span
                    className={classes.badge}
                    role='img'
                    aria-label={t(($) => $.UpgradeCount, { count: upgrades })}
                  >
                    {upgrades}
                  </span>
                )}
              </span>
              <span className={classes.label}>{item.label}</span>
            </UnstyledButton>
          ))}
        </div>
      ))}
    </nav>
  )
}
