'use client'

import { useState } from 'react'
import { Button, Icon, SearchField, Segmented } from '@omega-hub/ds'
import { CardResults, useCardSearch } from './wiki-bar'

type Mode = 'articles' | 'cards'

const MODES: { value: Mode; label: string; placeholder: string }[] = [
  { value: 'articles', label: 'Articles', placeholder: 'Search the wiki' },
  { value: 'cards', label: 'Cards', placeholder: 'Search cards by name or passcode' },
]

type WikiSearchProps = {
  /** Opens on the card search: where a card page's breadcrumb leads. */
  cards?: boolean
  defaultQuery?: string
  /** The index's other filters, kept across a new article search. */
  keep?: Record<string, string | undefined>
}

/**
 * The index's search. Articles is a plain GET form, so it works without JavaScript; Cards answers in place.
 * One box: switching keeps what was typed.
 */
export const WikiSearch = ({ cards: startOnCards, defaultQuery = '', keep = {} }: WikiSearchProps) => {
  const [mode, setMode] = useState<Mode>(startOnCards ? 'cards' : 'articles')
  const [query, setQuery] = useState(defaultQuery)
  const { open, label, cards } = useCardSearch(query, mode === 'cards')
  const placeholder = MODES.find((item) => item.value === mode)?.placeholder

  return (
    <form
      role="search"
      method="get"
      action="/wiki#articles"
      onSubmit={(event) => mode === 'cards' && event.preventDefault()}
      className="flex w-full max-w-150 flex-col gap-3"
    >
      <Segmented label="Search in" options={MODES} value={mode} onChange={setMode} size="sm" />

      <div className="flex flex-wrap gap-3">
        <SearchField
          label="Search the wiki"
          name={mode === 'articles' ? 'q' : undefined}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          maxLength={100}
          placeholder={placeholder}
          className="min-w-0 flex-[1_1_260px]"
        />
        {Object.entries(keep).map(([name, value]) => (value ? <input key={name} type="hidden" name={name} value={value} /> : null))}
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </div>

      {open ? <CardResults label={label} cards={cards} className="border border-cyan px-3.5" /> : null}
    </form>
  )
}

/** The header's search on an article: Enter searches titles, typing offers cards. A link to the index where the field wouldn't fit. */
export const HeaderSearch = () => {
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const { open, label, cards } = useCardSearch(query, focused)

  return (
    <>
      <form
        role="search"
        method="get"
        action="/wiki#articles"
        onFocus={() => setFocused(true)}
        onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setFocused(false)}
        className="relative hidden w-60 min-w-40 min-[1536px]:block"
      >
        <SearchField
          label="Search the wiki"
          name="q"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          maxLength={100}
          placeholder="Search articles or cards"
          className="min-w-0"
        />
        {open ? <CardResults label={label} cards={cards} className="absolute top-full right-0 z-(--z-dropdown) mt-2 w-90 border px-3.5" /> : null}
      </form>

      {/* The field needs 1536px beside an account, and gives way to a wide account cell by shrinking down to 160px. */}
      <Button href="/wiki" aria-label="Search the wiki" variant="secondary" size="icon" className="min-[1536px]:hidden">
        <Icon name="search" size={18} />
      </Button>
    </>
  )
}
