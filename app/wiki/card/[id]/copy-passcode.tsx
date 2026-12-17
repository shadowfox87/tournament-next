'use client'

import { useState } from 'react'
import { Button } from '@omega-hub/ds'

const LABEL = { idle: 'Copy passcode', done: 'Passcode copied', failed: "Couldn't copy" }

export const CopyPasscode = ({ id }: { id: number }) => {
  const [state, setState] = useState<keyof typeof LABEL>('idle')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(id))
      setState('done')
    } catch {
      setState('failed')
    }
    setTimeout(() => setState('idle'), 2000)
  }
  return (
    <Button variant="ghost" onClick={copy}>
      <span aria-live="polite">{LABEL[state]}</span>
    </Button>
  )
}
