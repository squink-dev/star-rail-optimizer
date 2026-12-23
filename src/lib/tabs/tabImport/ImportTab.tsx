import { Backup } from 'lib/tabs/tabImport/Backup'
import classes from 'lib/tabs/tabImport/ImportTab.module.css'
import { LiveImport } from 'lib/tabs/tabImport/LiveImport'
import { ScannerImport } from 'lib/tabs/tabImport/ScannerImport'
import { ScannerSources } from 'lib/tabs/tabImport/ScannerSources'

export function ImportTab() {
  return (
    <div className={classes.page}>
      <div className={classes.column}>
        <ScannerImport />
        <ScannerSources />
      </div>
      <div className={classes.column}>
        <LiveImport />
        <Backup />
      </div>
    </div>
  )
}
