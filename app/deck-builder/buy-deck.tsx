type List = { main: readonly (number | string)[]; extra: readonly (number | string)[]; side: readonly (number | string)[] }

/** The shared shopping handler reads this snapshot only when the player clicks. */
export function BuyDeck({ deck }: { deck: List }) {
  const cards = [...deck.main, ...deck.extra, ...deck.side]
  if (!cards.length) return null
  return (
    <button
      type="button"
      data-du-buy-deck={JSON.stringify(cards)}
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-cyan/40 bg-surface-300 px-3 py-2 text-cyan body-sm hover:text-ink"
    >
      Buy deck on TCGplayer <span className="text-xs text-ink-muted">Affiliate ↗</span>
    </button>
  )
}
