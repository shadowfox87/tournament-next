'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

/** The page's reads are cached for 15 s, so asking sooner gets the same answer. */
export const START_RETRY_MS = 15_000
/** How long to look for a tournament whose time has come. */
export const START_WINDOW_MS = 5 * 60_000

/**
 * Returns what to call when the next tournament's time comes. The API can take a while to list it as live, so the
 * page is read then and again until it is, for a few minutes. It can't live in the countdown: the first read may
 * already replace its card with the next tournament's.
 */
export const useStartRefresh = (live: boolean) => {
  const router = useRouter()
  const [startedAt, setStartedAt] = useState<number | null>(null)

  useEffect(() => {
    if (live || startedAt === null || Date.now() - startedAt >= START_WINDOW_MS) return
    router.refresh()
    const id = setInterval(() => {
      if (Date.now() - startedAt >= START_WINDOW_MS) clearInterval(id)
      else if (document.visibilityState === 'visible') router.refresh()
    }, START_RETRY_MS)
    return () => clearInterval(id)
  }, [live, startedAt, router])

  return useCallback(() => setStartedAt(Date.now()), [])
}
