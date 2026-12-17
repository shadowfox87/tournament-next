'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/** The API's own advice for a running tournament: re-read it every 30 s until it finishes. */
const POLL_MS = 30_000

/**
 * Re-reads the page while the tournament runs. A hidden tab is nobody watching: it waits, and catches up on
 * the way back. Renders nothing: the page says when it was read.
 */
export const LiveRefresh = () => {
  const router = useRouter()

  useEffect(() => {
    const read = () => {
      if (document.visibilityState === 'visible') router.refresh()
    }
    const id = setInterval(read, POLL_MS)
    document.addEventListener('visibilitychange', read)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', read)
    }
  }, [router])

  return null
}
