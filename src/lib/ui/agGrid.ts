// Grid pages import AgGridReact from here, so the library loads with the first grid page instead of at startup.
import {
  CellStyleModule,
  ClientSideRowModelApiModule,
  ClientSideRowModelModule,
  ColumnApiModule,
  ExternalFilterModule,
  InfiniteRowModelModule,
  LocaleModule,
  ModuleRegistry,
  PaginationModule,
  PinnedRowModule,
  provideGlobalGridOptions,
  RenderApiModule,
  RowApiModule,
  RowSelectionModule,
  ScrollApiModule,
} from 'ag-grid-community'

ModuleRegistry.registerModules([
  CellStyleModule,
  ClientSideRowModelApiModule,
  ClientSideRowModelModule,
  ColumnApiModule,
  ExternalFilterModule,
  InfiniteRowModelModule,
  LocaleModule,
  PaginationModule,
  PinnedRowModule,
  RenderApiModule,
  RowApiModule,
  RowSelectionModule,
  ScrollApiModule,
])
// Grid CSS reserves the vertical scrollbar gutter. Don't add it to the column widths again.
provideGlobalGridOptions({ theme: 'legacy', scrollbarWidth: 0 })

export {
  AgGridReact,
  type AgGridReactProps,
} from 'ag-grid-react'
