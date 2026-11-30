'use client'

import { useSyncExternalStore } from 'react'
import { getImageProps } from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { Decklist, type DecklistView, type DeckZones } from '@omega-hub/ds'
import { CARD_IMAGE_URL } from '@utils/const'
import type { Cards, DeckTypes } from '../cards'

const STORAGE_KEY = 'decklist-view'

/* Every decklist of the page is mounted and all but one hidden. `Decklist` reads its `storageKey` only on mount, so
   the next duelist's list would ignore a switch made on this one: they share this store instead. */
let picked: DecklistView | null = null
const listeners = new Set<() => void>()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const readView = (): DecklistView => {
  if (picked) return picked
  try {
    return localStorage.getItem(STORAGE_KEY) === 'written' ? 'written' : 'visual'
  } catch {
    return 'visual'
  }
}

const pickView = (view: DecklistView) => {
  picked = view
  try {
    localStorage.setItem(STORAGE_KEY, view)
  } catch {
    // Storage is blocked: the choice lasts until the page reloads.
  }
  for (const listener of listeners) listener()
}

/** The design system's `<img>` takes one URL: Next's 256px variant, sharp at 2x in the grid's widest cell. */
const scanOf = (id: number) => getImageProps({ src: CARD_IMAGE_URL(id), alt: '', width: 128, height: 187, quality: 60 }).props.src

const cardHref = (id: number) => `/wiki/card/${id}`

type DeckViewProps = {
  deck: DeckZones
  cards: Cards
  types: DeckTypes
}

/**
 * A registered deck in the design system's `Decklist`. A client component because its links and scans are functions.
 * Missing a few types, it drops the type counts and the written list names those cards; with none, only the scans show.
 */
export const DeckView = ({ deck, cards, types: { known, missing } }: DeckViewProps) => {
  const t = useTranslations('Tournaments')
  const locale = useLocale()
  const stored = useSyncExternalStore(subscribe, readView, () => 'visual' as const)
  const view = known ? stored : 'visual'
  const names = missing.map((id) => cards[id]?.name || t('stats.fallbackName', { id }))

  return (
    <div className="flex flex-col gap-4">
      <Decklist
        deck={deck}
        cards={cards}
        cardHref={cardHref}
        cardImage={(id) => scanOf(cards[id]?.scan ?? id)}
        view={view}
        onViewChange={pickView}
        header={known}
        typeCounts={!missing.length}
        sort
      />
      {view === 'written' && missing.length ? (
        <p className="m-0 text-ink-muted caption">
          {t('standings.untyped', { count: missing.length, cards: new Intl.ListFormat(locale, { type: 'conjunction' }).format(names) })}
        </p>
      ) : null}
    </div>
  )
}
