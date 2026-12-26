import { HoverCard } from '@mantine/core'
import { Assets } from 'lib/rendering/assets'
import { ScoringType } from 'lib/scoring/scoringConfig'
import { useRelicById } from 'lib/stores/relic/relicStore'
import { RelicPreview } from 'lib/tabs/tabRelics/RelicPreview'
import classes from 'lib/tabs/tabRoster/RelicLine.module.css'
import { useSalvagerNames } from 'lib/tabs/tabSalvager/useSalvagerNames'
import { localeNumber_0 } from 'lib/utils/i18nUtils'
import { truncate10ths } from 'lib/utils/mathUtils'
import { isFlat } from 'lib/utils/statUtils'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type {
  Relic,
  RelicId,
} from 'types/relic'

/** A relic in short. Hovering shows the whole relic. */
export function RelicLine({ id, note, showSubstats = false }: { id: RelicId, note?: ReactNode, showSubstats?: boolean }) {
  const { t } = useTranslation('common')
  const { setName } = useSalvagerNames()
  const relic = useRelicById(id)
  if (!relic) return null

  const describeSubstat = ({ stat, value }: Relic['substats'][number]) =>
    `${t(($) => $.ReadableStats[stat])} ${localeNumber_0(truncate10ths(value))}${isFlat(stat) ? '' : '%'}`

  return (
    <HoverCard openDelay={250} closeDelay={0} position='right' withinPortal>
      <HoverCard.Target>
        <div className={classes.line}>
          <img src={Assets.getSetImage(relic.set, relic.part)} alt='' className={classes.icon} />
          <div className={classes.text}>
            <div>{t(($) => $.ReadableParts[relic.part])}, {t(($) => $.ShortReadableStats[relic.main.stat])} +{relic.enhance}</div>
            <div className={classes.note}>{note ?? setName(relic.set)}</div>
            {showSubstats && (
              <div className={classes.note}>
                {relic.substats.map(describeSubstat).join(', ')}
              </div>
            )}
          </div>
        </div>
      </HoverCard.Target>
      <HoverCard.Dropdown p={0} bg='transparent' bd='none'>
        <RelicPreview relic={relic} scoringType={ScoringType.NONE} unhoverable />
      </HoverCard.Dropdown>
    </HoverCard>
  )
}
