import classes from 'lib/characterPreview/scoring/RollCountDisplay.module.css'
import { numberToLocaleString } from 'lib/utils/i18nUtils'

export function RollCountDisplay({ effective, total }: {
  effective: number,
  total: number,
}) {
  return (
    <span className={classes.count}>
      <span>{numberToLocaleString(effective, 1)}</span>
      <span className={classes.slash}>/</span>
      <span className={classes.total}>{numberToLocaleString(total)}</span>
    </span>
  )
}
