'use client'

import { Chip, DataTable, type Column } from '@omega-hub/ds'
import type { LegalityRow } from '@utils/wiki'

/** Module-level and client-side: a column's `render` can't cross from a server component. */
const COLUMNS: Column<LegalityRow>[] = [
  { key: 'list', label: 'Banlist', strong: true },
  { key: 'status', label: 'Status', render: (row) => <Chip tone={row.status === 'Unlimited' ? 'positive' : row.tone}>{row.status}</Chip> },
  { key: 'copies', label: 'Copies', numeric: true },
]

export const LegalityTable = ({ rows }: { rows: LegalityRow[] }) => (
  <div className="overflow-x-auto">
    <DataTable columns={COLUMNS} rows={rows} rowKey={(row) => row.list} caption="Status of this card on each banlist in the Omega client" />
  </div>
)
