'use client'

import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useTranslations } from 'next-intl'
import type { NodeColumn, NodeRow } from '@omega/tournament/node-table'

export type StandingsRow = NodeRow & {
  /** The decklist the row opens, under the table. */
  deck: React.ReactNode
}

type StandingsTableProps = {
  columns: NodeColumn[]
  /** The deck cell opens the list. The duelist links to their profile. */
  rows: StandingsRow[]
  label: string
  /** What goes between the table and the decklist. */
  children: React.ReactNode
}

/**
 * The final standings: a row opens its decklist under the table, the winner's first. Every list comes rendered
 * from the server and the ones not picked are hidden, so they are all in the page's HTML. `DataTable` has no row
 * clicks, so this is its own table, styled after it.
 */
// ponytail: ~7 KB gzipped a decklist; switch to `?deck=` if 64-player events hurt.
export const StandingsTable = ({ columns, rows, label, children }: StandingsTableProps) => {
  const t = useTranslations('Tournaments.standings')
  const [picked, setPicked] = useState(rows[0]?.id)
  const decks = useRef<HTMLDivElement>(null)

  const pick = (id: StandingsRow['id']) => {
    // The list has to be on the page before it can scroll into view.
    flushSync(() => setPicked(id))
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    decks.current?.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' })
  }

  return (
    <>
      <div className="overflow-x-auto border border-line">
        <table aria-label={label} className="ot-table min-w-215">
          <thead>
            <tr className="signal-sm">
              {columns.map((column) => (
                <th key={column.key} scope="col" style={{ width: column.width }} className={column.numeric ? 'num' : undefined}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const on = row.id === picked
              return (
                // The whole row is a target for the pointer; its button is the keyboard's, and its click bubbles here.
                <tr key={row.id} data-pick={on ? 'on' : 'off'} onClick={(event) => {
                  if (!(event.target instanceof Element && event.target.closest('a'))) pick(row.id)
                }}>
                  {columns.map(({ key, numeric }) => (
                    <td key={key} className={numeric ? 'num' : undefined}>
                      {key === 'deck' ? (
                        <button type="button" aria-pressed={on} className="cursor-pointer text-left">
                          {row.cells[key]}
                          <span className="sr-only">{t('showDecklist')}</span>
                        </button>
                      ) : (
                        row.cells[key]
                      )}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {children}
      <div ref={decks} className="scroll-my-20">
        {rows.map((row) => (
          <div key={row.id} hidden={row.id !== picked}>
            {row.deck}
          </div>
        ))}
      </div>
    </>
  )
}
