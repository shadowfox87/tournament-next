'use client'

import { useEffect, useRef, useState } from 'react'
import { Alert } from '@ui/alert'
import { Button } from '@ui/button'
import { LineChart } from '@ui/chart'
import { Chip } from '@ui/chip'
import { DataTable } from '@ui/data-table'
import { Dialog } from '@ui/dialog'
import { SearchField, TextInput } from '@ui/field'
import { PageHeader } from '@ui/page-header'
import { useResource } from '@hooks/index'
import { count, dayLabel } from '@utils/format'
import {
  deleteApiKey,
  getApiUsage,
  issueApiKey,
  listApiAccounts,
  panelErrorText,
  updateApiAccount,
  type ApiAccount,
  type ApiUsageDay,
} from '@utils/panel'
import { useAction } from '../shared'

const SNOWFLAKE = /^\d{15,20}$/

/** What the key dialog needs; the issue answer's account has no usage numbers. */
type Owner = Pick<ApiAccount, 'discordId' | 'discordUsername'>
type Issued = { key: string; owner: Owner }
type Confirm = { account: Owner; action: 'rotate' | 'delete' | 'block' }

const RateLimit = ({ account, busy, onSave }: { account: ApiAccount; busy: boolean; onSave: (rateLimit: number) => void }) => {
  const [value, setValue] = useState(String(account.rateLimit))
  const next = Number(value)
  const valid = Number.isInteger(next) && next >= 1 && next <= 10000
  const changed = valid && next !== account.rateLimit
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (changed && !busy) onSave(next)
      }}
    >
      <TextInput aria-label={`Requests a minute for ${account.discordUsername}`} inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} plateClassName="w-24" />
      <Button type="submit" variant="ghost" size="mono" disabled={!changed || busy}>Save</Button>
    </form>
  )
}

/** Issue a key for any Discord id, even one that never opened the portal. Clears only on success. */
const IssueForm = ({ busy, onIssue }: { busy: boolean; onIssue: (discordId: string, username: string) => Promise<boolean> }) => {
  const [id, setId] = useState('')
  const [name, setName] = useState('')
  const valid = SNOWFLAKE.test(id.trim())
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid || busy) return
        void onIssue(id.trim(), name.trim()).then((done) => {
          if (!done) return
          setId('')
          setName('')
        })
      }}
    >
      <span className="flex flex-wrap gap-3">
        <TextInput mono aria-label="Discord ID to issue a key for" placeholder="Discord ID" value={id} onChange={(e) => setId(e.target.value)} plateClassName="min-w-56 flex-1" />
        <TextInput aria-label="Name for a new account (optional)" placeholder="Name (optional)" value={name} onChange={(e) => setName(e.target.value)} plateClassName="min-w-48 flex-1" />
        <Button type="submit" variant="secondary" size="mono-md" disabled={busy || !valid}>Issue key</Button>
      </span>
      <span className="text-ink-muted caption">
        If the account already has a key you&apos;re asked before it&apos;s replaced. The name is only for an account that doesn&apos;t exist yet. Without one, the Omega username is used, or the ID.
      </span>
    </form>
  )
}

/**
 * The plain key exists only in the answer that made it. The dialog can't be dismissed by a stray
 * Escape or click: only Done closes it, and Done asks first if the key wasn't copied.
 */
const NewKeyDialog = ({ issued, onClose }: { issued: Issued | null; onClose: () => void }) => {
  const [copied, setCopied] = useState<'idle' | 'copied' | 'error'>('idle')
  const copy = () => {
    // Undefined outside a secure context (plain http on a LAN IP): say so instead of throwing.
    if (!navigator.clipboard) return setCopied('error')
    navigator.clipboard.writeText(issued?.key ?? '').then(
      () => setCopied('copied'),
      () => setCopied('error'),
    )
  }
  const done = () => {
    if (copied !== 'copied' && !window.confirm('You haven’t copied the key. It can’t be shown again. Close anyway?')) return
    setCopied('idle')
    onClose()
  }
  return (
    <Dialog
      open={issued !== null}
      dismissable={false}
      // Fires when Done already closed it (the native close event): nothing left to ask.
      onClose={() => setCopied('idle')}
      eyebrow={issued ? `${issued.owner.discordUsername} · ${issued.owner.discordId}` : undefined}
      title="New API key"
      description="Copy it now and hand it to its owner. It's stored hashed and won't be shown again."
      footer={
        <>
          <span aria-live="polite" className="mr-auto text-ink-muted signal-sm">
            {copied === 'copied' ? 'Copied.' : copied === 'error' ? 'Couldn’t copy. Select it by hand.' : ''}
          </span>
          <Button variant="secondary" autoFocus onClick={copy}>Copy key</Button>
          <Button variant="ghost" onClick={done}>Done</Button>
        </>
      }
    >
      {/* Masked for session-replay tags a tag manager might load. */}
      <code className="block break-all select-all data" data-clarity-mask="true" data-hj-suppress="" data-private="">
        {issued?.key}
      </code>
    </Dialog>
  )
}

const Usage = ({ account, onClose }: { account: ApiAccount; onClose: () => void }) => {
  const [days, setDays] = useState<ApiUsageDay[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    heading.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    let live = true
    getApiUsage(account.discordId, 30).then(
      (d) => live && setDays(d),
      (e) => live && setError(panelErrorText(e)),
    )
    return () => {
      live = false
    }
  }, [account.discordId])

  const total = days?.reduce((sum, d) => sum + d.requests, 0) ?? 0
  const limited = days?.reduce((sum, d) => sum + d.limited, 0) ?? 0
  return (
    <section className="flex scroll-mt-6 flex-col gap-3" aria-labelledby={`usage-${account.discordId}`}>
      <span className="flex items-center justify-between gap-4">
        <h2 ref={heading} tabIndex={-1} id={`usage-${account.discordId}`} className="text-ink-muted signal-sm outline-none">
          Usage · {account.discordUsername} · last 30 days (UTC) · {count(total)} requests, {count(limited)} over the limit
        </h2>
        <Button variant="ghost" size="mono" onClick={onClose}>Close</Button>
      </span>
      {error ? <Alert tone="negative" title="Couldn't read the usage">{error}</Alert> : null}
      {days ? (
        <LineChart
          title={`Requests per day for ${account.discordUsername}`}
          labels={days.map((d) => d.day.slice(5))}
          series={[
            { name: 'Requests', data: days.map((d) => d.requests) },
            { name: 'Over the limit (429)', data: days.map((d) => d.limited) },
          ]}
          format={count}
        />
      ) : error ? null : (
        <span className="text-ink-muted caption">Loading…</span>
      )}
    </section>
  )
}

const CONFIRM = {
  rotate: {
    title: (name: string) => `Rotate the key of ${name}?`,
    body: 'The current key stops working at once and a new one is shown to you once.',
    label: 'Rotate key',
    doing: 'Rotating…',
  },
  delete: {
    title: (name: string) => `Delete the key of ${name}?`,
    body: 'The key stops working at once. The account, its limit and its usage stay, and the owner can make a new key in the portal.',
    label: 'Delete key',
    doing: 'Deleting…',
  },
  block: {
    title: (name: string) => `Block ${name}?`,
    body: 'The key stops working at once and the owner can’t make another. Unblocking later doesn’t bring this key back: a new one has to be issued.',
    label: 'Block account',
    doing: 'Blocking…',
  },
} as const

/** Search waits for a pause in typing, so the list isn't fetched once per key. */
const useDebounced = (value: string, ms = 300) => {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(timer)
  }, [value, ms])
  return settled
}

const ApiKeysPage = () => {
  const [query, setQuery] = useState('')
  const search = useDebounced(query.trim())
  const accounts = useResource(`api-accounts:${search}`, (signal) => listApiAccounts(signal, search))
  const { run, pending, busy } = useAction(accounts.reload)
  const [issued, setIssued] = useState<Issued | null>(null)
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [watching, setWatching] = useState<ApiAccount | null>(null)

  const issue = (owner: Owner, username?: string) =>
    run(
      `issue:${owner.discordId}`,
      issueApiKey(owner.discordId, username).then((r) => setIssued({ key: r.key, owner: r.account })),
      { title: `Key issued for ${owner.discordUsername}` },
    )

  /** From the form: an account that already has a key goes through the rotate confirmation. */
  const issueById = async (discordId: string, username: string): Promise<boolean> => {
    let known: ApiAccount | undefined
    try {
      // Exact lookup, not the loaded page: the list stops at 200 and may be stale.
      known = (await listApiAccounts(undefined, discordId)).find((a) => a.discordId === discordId)
    } catch {
      known = undefined
    }
    if (known?.keyPrefix) {
      setConfirm({ account: known, action: 'rotate' })
      return true
    }
    return issue({ discordId, discordUsername: known?.discordUsername || username || discordId }, username || undefined)
  }

  const confirmed = () => {
    if (!confirm) return
    const { account, action } = confirm
    const request =
      action === 'rotate'
        ? issue(account)
        : action === 'delete'
          ? run(`delete:${account.discordId}`, deleteApiKey(account.discordId), { title: `Key of ${account.discordUsername} deleted` })
          : run(`block:${account.discordId}`, updateApiAccount(account.discordId, { blocked: true }), { title: `${account.discordUsername} blocked` })
    // Stays open while the write runs, so its button can say what it's doing.
    void request.then(() => setConfirm(null))
  }

  const confirmText = confirm ? CONFIRM[confirm.action] : null
  const confirmPending = confirm !== null && pending === `${confirm.action === 'rotate' ? 'issue' : confirm.action}:${confirm.account.discordId}`

  return (
    <>
      <PageHeader
        flush
        eyebrow={`Staff · ${count(accounts.data?.length ?? 0)} accounts${search ? ' found' : ''}`}
        title="API keys"
        lead="Accounts of the public API portal, most recently used first. Owners make their own key when they log in to the portal. Here you can also issue or delete a key for any Discord ID, set the limit, block an account and follow its usage."
      />
      <IssueForm busy={busy} onIssue={issueById} />
      <SearchField label="Search accounts by Discord ID or name" placeholder="Search by Discord ID or name" value={query} onChange={(e) => setQuery(e.target.value)} />
      {accounts.error ? <Alert tone="negative" title="Couldn't read the accounts">{panelErrorText(accounts.error)}</Alert> : null}
      <div className="overflow-x-auto">
        <DataTable
          rows={accounts.data ?? []}
          rowKey={(a) => a.discordId}
          empty={accounts.data ? (search ? 'No account matches.' : 'No account yet.') : 'Loading…'}
          columns={[
            {
              key: 'name',
              label: 'Account',
              strong: true,
              render: (a) => (
                <span className="flex flex-col">
                  <span>{a.discordUsername}</span>
                  <span className="font-normal text-ink-muted data">{a.discordId}</span>
                </span>
              ),
            },
            { key: 'key', label: 'Key', render: (a) => <span className="data">{a.keyPrefix ? `${a.keyPrefix}…` : 'None yet'}</span> },
            {
              key: 'usage',
              label: 'Requests today · 30 days',
              render: (a) => (
                <span className="flex items-center gap-2">
                  <span className="data">{count(a.requestsToday)} · {count(a.requests30d)}</span>
                  <Button variant="ghost" size="mono" aria-label={`Usage chart for ${a.discordUsername}`} onClick={() => setWatching(a)}>Chart</Button>
                </span>
              ),
            },
            { key: 'used', label: 'Last used', render: (a) => (a.lastUsedAt ? dayLabel(a.lastUsedAt) : 'Never') },
            { key: 'state', label: 'State', render: (a) => (a.blockedAt ? <Chip tone="negative">Blocked</Chip> : <Chip tone="positive">Active</Chip>) },
            {
              key: 'limit',
              label: 'Requests a minute',
              render: (a) => (
                <RateLimit
                  key={a.rateLimit}
                  account={a}
                  busy={busy}
                  onSave={(rateLimit) => void run(`limit:${a.discordId}`, updateApiAccount(a.discordId, { rateLimit }), { title: `Limit of ${a.discordUsername} set to ${count(rateLimit)} a minute` })}
                />
              ),
            },
            {
              key: 'actions',
              label: <span className="block text-right">Actions</span>,
              render: (a) => (
                <span className="flex justify-end gap-2">
                  {a.blockedAt ? null : a.keyPrefix ? (
                    <Button variant="ghost" size="mono" disabled={busy} onClick={() => setConfirm({ account: a, action: 'rotate' })}>Rotate</Button>
                  ) : (
                    // The list may be stale (the owner may have made a key since): ask again by id.
                    <Button variant="ghost" size="mono" disabled={busy} onClick={() => void issueById(a.discordId, '')}>
                      {pending === `issue:${a.discordId}` ? 'Issuing…' : 'Issue'}
                    </Button>
                  )}
                  {a.keyPrefix ? (
                    <Button variant="danger-outline" size="mono" disabled={busy} onClick={() => setConfirm({ account: a, action: 'delete' })}>Delete key</Button>
                  ) : null}
                  {a.blockedAt ? (
                    <Button variant="ghost" size="mono" disabled={busy} onClick={() => void run(`unblock:${a.discordId}`, updateApiAccount(a.discordId, { blocked: false }), { title: `${a.discordUsername} unblocked` })}>
                      {pending === `unblock:${a.discordId}` ? 'Unblocking…' : 'Unblock'}
                    </Button>
                  ) : (
                    <Button variant="danger-outline" size="mono" disabled={busy} onClick={() => setConfirm({ account: a, action: 'block' })}>Block</Button>
                  )}
                </span>
              ),
            },
          ]}
        />
      </div>
      <span className="text-ink-muted caption">
        Shows up to 200 accounts; search to find the rest. Usage counts every answer to a valid key, over-the-limit ones included, and runs about a minute behind.
      </span>
      {watching ? <Usage key={watching.discordId} account={watching} onClose={() => setWatching(null)} /> : null}

      <NewKeyDialog issued={issued} onClose={() => setIssued(null)} />
      <Dialog
        size="sm"
        open={confirm !== null}
        onClose={() => !confirmPending && setConfirm(null)}
        title={confirm && confirmText ? confirmText.title(confirm.account.discordUsername) : ''}
        footer={
          <>
            <Button variant="ghost" disabled={confirmPending} onClick={() => setConfirm(null)}>Cancel</Button>
            <Button variant="danger" onClick={confirmed} disabled={busy}>
              {confirmPending ? confirmText?.doing : confirmText?.label}
            </Button>
          </>
        }
      >
        <p className="sm">{confirmText?.body}</p>
      </Dialog>
    </>
  )
}

export default ApiKeysPage
