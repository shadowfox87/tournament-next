'use client'

import { WikiInfobox } from '@omega-hub/ds'
import { COMPACT } from './article'
import { useLocalDay } from './local-day'

type GlanceProps = { topic?: string; formats: string[]; author: string; updatedAt: string; views?: number }

/** The side box of an article without an infobox of its own. A client component: its date is the reader's, as everywhere on the page. */
export const Glance = ({ topic, formats, author, updatedAt, views }: GlanceProps) => {
  const updated = useLocalDay(updatedAt)
  const facts = [
    { label: 'Topic', value: topic },
    { label: 'Formats', value: formats.join(', ') },
    { label: 'Author', value: author },
    { label: 'Updated', value: updated },
    { label: 'Views', value: views === undefined ? undefined : COMPACT.format(views) },
  ]
  return <WikiInfobox title="At a glance" infobox={{ facts: facts.flatMap(({ label, value }) => (value ? [{ label, value }] : [])) }} />
}
