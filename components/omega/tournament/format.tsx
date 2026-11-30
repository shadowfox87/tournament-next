import { twMerge } from 'tailwind-merge'
import { Chip, type CutStyle } from '@omega-hub/ds'

/** A format's accent. Edison has no ladder color: it takes the gold of Time Wizard. */
const COLOR: Record<string, string> = {
  TCG: 'var(--color-ladder-tcg)',
  Genesys: 'var(--color-ladder-genesys)',
  Edison: 'var(--color-gold)',
  'Rush Duel': 'var(--color-cyan)',
}

export const formatColor = (format: string | null | undefined) => COLOR[format ?? ''] ?? 'var(--color-ink-muted)'

type FormatChipProps = { format: string | null; children?: React.ReactNode; className?: string }

/** The format, or text about it, edged in its accent. It always shows a name, so the color is never alone. */
export const FormatChip = ({ format, children, className }: FormatChipProps) => {
  const style: CutStyle = { '--edge': formatColor(format) }
  return (
    <Chip style={style} className={twMerge('text-ink', className)}>
      {children ?? format}
    </Chip>
  )
}
