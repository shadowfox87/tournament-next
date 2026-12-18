'use client'

import { BuyDeck } from '@app/deck-builder/buy-deck'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useAuth } from '@contexts/auth/auth.context'
import { API_URL } from '@utils/auth'
import { DeckBrowser } from './deck-browser'

type Build = { id: string; label: string; ladder: string; matches: number; first: string; last: string }
type Cards = { main: string[]; extra: string[]; side: string[] }
type Saved = { id: string; created: boolean }
const control = 'min-h-11 rounded-lg border border-white/20 bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-40'
const action = control + ' cursor-pointer hover:border-teal-400 focus-visible:outline-teal-300'
const selected = ' border-teal-400! text-teal-300!'
const size = 12

async function request<T>(owner: string, path: string, signal?: AbortSignal, restore = false): Promise<T> {
  const response = await fetch(API_URL + '/decks/recovery/' + path, {
    method: restore ? 'POST' : 'GET', cache: 'no-store', credentials: 'include', signal,
    headers: { 'X-Recovery-Account': owner },
  })
  if (!response.ok) throw new Error(response.status === 409 ? 'Your library is full. Free a slot and try again.'
    : [401,403].includes(response.status) ? 'Sign in again to view your builds.' : 'Could not access this build. Please try again.')
  return response.json()
}

export function PersonalDecks({ userId }: { userId: string }) {
  const { user } = useAuth()
  const recovered = useSearchParams().get('view') === 'recovered'
  if (user?.id !== userId) return <DeckBrowser userId={userId} />
  const base = '/profile/' + userId + '/my-decks'
  return <>
    <nav aria-label="Deck library" className="flex flex-wrap gap-2">
      <Link href={base} className={action + (!recovered ? selected : '')} aria-current={!recovered ? 'page' : undefined}>Saved Decks</Link>
      <Link href={base + '?view=recovered'} className={action + (recovered ? selected : '')} aria-current={recovered ? 'page' : undefined}>Recovered Decks</Link>
    </nav>
    {recovered ? <Archive key={userId} owner={userId} /> : <DeckBrowser userId={userId} />}
  </>
}

function Archive({ owner }: { owner: string }) {
  const [data, setData] = useState<Build[]>()
  const [error, setError] = useState('')
  const [query, search] = useState('')
  const [format, filter] = useState('')
  const [recent, sort] = useState(false)
  const [page, go] = useState(0)
  const [open, expand] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    request<Build[]>(owner, 'list', controller.signal).then(setData).catch(e => {
      if (!controller.signal.aborted) setError(e.message)
    })
    return () => controller.abort()
  }, [owner])
  if (error) return <p role="alert">{error}</p>
  if (!data) return <p role="status">Loading your ranked history…</p>
  if (!data.length) return <p>No builds were recovered for this account from the ranked snapshot.</p>
  const rows = data.filter(b => (!format || b.ladder === format) && b.label.toLowerCase().includes(query.trim().toLowerCase()))
  if (recent) rows.sort((a,b) => b.last.localeCompare(a.last))
  const start = page * size
  return <section className="flex flex-col gap-4 text-ink">
    <div>
      <h2 className="text-xl font-semibold">Your ranked builds · {data.length}</h2>
      <p className="mt-2 text-sm text-ink-muted">Only you can see this archive. These builds come from ranked matches before the Hub rebuild. Names are estimated. Check the current banlist before playing.</p>
    </div>
    <div className="flex flex-wrap gap-2">
      <input type="search" aria-label="Search builds" placeholder="Search by deck name" className={control + ' min-w-0 grow'} value={query} onChange={e => { search(e.target.value); go(0) }} />
      <select aria-label="Format" className={control} value={format} onChange={e => { filter(e.target.value); go(0) }}>
        <option value="">All formats</option><option>TCG</option><option>Genesys</option>
      </select>
      <select aria-label="Order" className={control} onChange={e => { sort(e.target.value === 'recent'); go(0) }}>
        <option value="plays">Most played</option><option value="recent">Most recent</option>
      </select>
    </div>
    {!rows.length && <p>No matching builds.</p>}
    {rows.slice(start,start + size).map(b => <article key={b.id} className="rounded-xl border border-white/15 bg-white/5">
      <button type="button" aria-expanded={open === b.id} onClick={() => expand(open === b.id ? '' : b.id)}
        className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl p-4 text-left hover:bg-white/5">
        <span><strong>{b.label}</strong> <span className="ml-2 text-xs text-teal-300">{b.ladder}</span>
          <span className="mt-1 block text-sm text-ink-muted">{b.first === b.last ? b.last : b.first + ' – ' + b.last} UTC</span></span>
        <span className="text-sm">{b.matches} {b.matches === 1 ? 'match' : 'matches'} · {open === b.id ? 'Hide' : 'Preview'}</span>
      </button>
      {open === b.id && <Preview owner={owner} id={b.id} />}
    </article>)}
    {rows.length > size && <div className="flex flex-wrap items-center justify-between gap-2">
      <button className={action} disabled={!page} onClick={() => go(page-1)}>Previous</button>
      <span>{start+1}–{Math.min(start+size, rows.length)} of {rows.length}</span>
      <button className={action} disabled={start+size >= rows.length} onClick={() => go(page+1)}>Next</button>
    </div>}
  </section>
}

function Preview({ owner, id }: { owner: string; id: string }) {
  const [cards, show] = useState<Cards>()
  const [error, fail] = useState('')
  const [saved, done] = useState<Saved>()
  const [busy, wait] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    request<Cards>(owner,id,controller.signal).then(show).catch(e => {
      if (!controller.signal.aborted) fail(e.message)
    })
    return () => controller.abort()
  }, [owner,id])
  async function restore() {
    wait(true)
    fail('')
    try { done(await request<Saved>(owner,id+'/restore',undefined,true)) }
    catch (e) { fail((e as Error).message) }
    finally { wait(false) }
  }
  return <div className="border-t border-white/10 p-4">
    {error && <p role="alert">{error}</p>}
    {!cards && !error && <p role="status">Loading cards…</p>}
    {cards && <>
      <div className="mb-5 grid gap-5 md:grid-cols-3">
        {(['main','extra','side'] as const).map(zone => <div key={zone}>
          <h3 className="mb-2 font-semibold text-teal-300 capitalize">{zone} · {cards[zone].length}</h3>
          <ul className="space-y-1 text-sm">{Array.from(new Set(cards[zone])).sort().map(name =>
            <li key={name}>{cards[zone].filter(n => n === name).length} × {name}</li>)}</ul>
        </div>)}
      </div>
      <BuyDeck deck={cards} />
      {saved ? <p role="status">{saved.created ? 'Saved privately.' : 'Already in your library. Visibility unchanged.'} <Link className="underline" href={'/deck-builder/'+saved.id}>Open deck</Link></p>
        : <button className={action + selected} disabled={busy} onClick={restore}>{busy ? 'Restoring…' : 'Restore privately'}</button>}
    </>}
  </div>
}
