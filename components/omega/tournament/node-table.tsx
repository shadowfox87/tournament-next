'use client'

import type { ReactNode } from 'react'
import { DataTable, type Column } from '@omega-hub/ds'

export type NodeColumn = Omit<Column<NodeRow>, 'render' | 'sort'>

export type NodeRow = {
  id: string | number
  /** What each column shows, by its `key`. */
  cells: Record<string, ReactNode>
}

type NodeTableProps = {
  columns: NodeColumn[]
  rows: NodeRow[]
  /** Names the table for screen readers. */
  label: string
  /** The table's own: its minimum width, past which it scrolls. */
  className: string
}

/** The design system's `DataTable` for a server component, which can send it cells but not `render` functions. */
export const NodeTable = ({ columns, rows, label, className }: NodeTableProps) => (
  <div className="overflow-x-auto">
    <DataTable
      columns={columns.map((column) => ({ ...column, render: (row: NodeRow) => row.cells[column.key] }))}
      rows={rows}
      rowKey={(row) => row.id}
      caption={label}
      className={`[&>caption]:sr-only ${className}`}
    />
  </div>
)
