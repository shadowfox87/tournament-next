'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@omega-hub/ds'
import { useAuth } from '@contexts/auth/auth.context'
import { can, restoreRevision } from '@utils/articles'

/**
 * Restoring is a normal edit: the old title and body come back as a **new** revision, so the
 * restore itself can be undone, and publication is left exactly as it was.
 */
export const RestoreButton = ({ slug, revisionId }: { slug: string; revisionId: string }) => {
  const { user } = useAuth()
  const router = useRouter()
  const [status, setStatus] = useState<'idle' | 'saving' | 'error'>('idle')

  if (!can(user, 'wiki.write')) return null

  const restore = async () => {
    setStatus('saving')
    try {
      const article = await restoreRevision(slug, revisionId)
      router.push(`/wiki/${article.slug}`)
      router.refresh()
    } catch (error) {
      console.error(error)
      setStatus('error')
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="sm" onClick={restore} disabled={status === 'saving'}>
        {status === 'saving' ? 'Restoring…' : 'Restore this version'}
      </Button>
      <p aria-live="polite" className="text-crimson-lift body-sm">
        {status === 'error' ? "Couldn't restore that version." : ''}
      </p>
    </div>
  )
}
