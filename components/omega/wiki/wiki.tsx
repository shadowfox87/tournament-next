import { WikiCallout } from '@omega-hub/ds'

/** Horizontal rhythm of every wiki block, lined up with the rails on the rest of the site. */
export const WIKI_PAD = 'px-5.5 lg:px-11'

/** A note, for the rules that are easy to read the wrong way round. */
export const Callout = ({ children }: { children: React.ReactNode }) => (
  <WikiCallout tone="cyan">
    <p>{children}</p>
  </WikiCallout>
)

export const LINK = 'text-cyan-lift hover:text-ink'

/** Every link inside an article's content opens in a new tab, so the reader keeps their place. In-page anchors don't use it. */
export const NEW_TAB = { target: '_blank', rel: 'noopener noreferrer' } as const
