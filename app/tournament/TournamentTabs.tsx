import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { twMerge } from 'tailwind-merge'

const TABS = ['standings', 'rounds', 'stats'] as const

export type Tab = (typeof TABS)[number]

/** `?tab=` as the URL has it: the standings unless it names another tab. */
export const tabOf = (value: unknown): Tab => ((TABS as readonly unknown[]).includes(value) ? (value as Tab) : 'standings')

type TournamentTabsProps = {
  id: number
  tab: Tab
  /** After a label, in parentheses: entrants, rounds. */
  counts: Partial<Record<Tab, number>>
}

/**
 * The design system's TabBar as links (`?tab=`), which its buttons can't be: the page renders on the server
 * and each section has a URL.
 */
export const TournamentTabs = ({ id, tab, counts }: TournamentTabsProps) => {
  const t = useTranslations('Tournaments.detail.tabs')
  return (
    <nav aria-label={t('label')} className="flex w-full shrink-0 border-b border-line">
      {TABS.map((key) => {
        const on = key === tab
        return (
          <Link
            key={key}
            href={key === 'standings' ? `/tournament/${id}` : `/tournament/${id}?tab=${key}`}
            scroll={false}
            aria-current={on ? 'page' : undefined}
            className={twMerge(
              'flex min-h-11 min-w-0 flex-1 items-center justify-center px-1 text-center signal-strong max-[480px]:text-[11px] max-[480px]:tracking-[0.04em]',
              on ? 'text-ink shadow-tab-active' : 'text-ink-muted hover:text-ink',
            )}
          >
            {t(key)}
            {counts[key] !== undefined ? ` (${counts[key]})` : null}
          </Link>
        )
      })}
    </nav>
  )
}
