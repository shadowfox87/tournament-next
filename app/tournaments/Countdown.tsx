'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'

/** Rounded up, so it's zero at the start and never before. */
const secondsTo = (to: string, from: number) => Math.max(0, Math.ceil((Date.parse(to) - from) / 1000))
const pad = (value: number) => String(value).padStart(2, '0')

type CountdownProps = {
  to: string
  /** When the server read the API, ISO: the first render's clock, so it matches on hydration. */
  now: string
  /** The seconds' color. */
  color: string
  /** Called once, when the time comes. Keep it stable. */
  onStart: () => void
}

/** Time left to `to`, ticking. Key it on `to`. */
export const Countdown = ({ to, now, color, onStart }: CountdownProps) => {
  const t = useTranslations('Tournaments.list.next')
  const [left, setLeft] = useState(() => secondsTo(to, Date.parse(now)))

  useEffect(() => {
    const id = setInterval(() => {
      const seconds = secondsTo(to, Date.now())
      setLeft(seconds)
      if (seconds) return
      clearInterval(id)
      onStart()
    }, 1000)
    return () => clearInterval(id)
  }, [to, onStart])

  if (!left) return <span className="text-ink signal-strong">{t('startingNow')}</span>

  const days = Math.floor(left / 86_400)
  return (
    <>
      <span className="flex-1 text-ink-dim signal-sm">{t('startsIn')}</span>
      <span role="timer" className="stat text-[28px] text-ink">
        {days ? `${t('days', { days })} ` : ''}
        {pad(Math.floor(left / 3600) % 24)}:{pad(Math.floor(left / 60) % 60)}:<span style={{ color }}>{pad(left % 60)}</span>
      </span>
    </>
  )
}
