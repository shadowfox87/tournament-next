import { WikiBlocks, type WikiBlocksProps, type WikiCardFrame, type WikiDeck } from '@omega-hub/ds'
import { CARD_ART_URL, CARD_IMAGE_URL } from '@utils/const'
import { frameKey, type DocHtml, type WikiDoc, type WikiStatisticsDeck } from '@utils/wiki-doc'
import { statisticsDeckHref } from '@utils/wiki-statistics-deck'
import { articleShareUrl } from './share'
import { ShareButtons } from './share-buttons'

/** A stored deck holds passcodes; the design system draws cover URLs. A draft's empty deck links nowhere. */
export const withCovers = (deck: WikiStatisticsDeck): WikiDeck => ({
  ...deck,
  faces: deck.faces.map(CARD_ART_URL),
  href: deck.key ? statisticsDeckHref(deck) : undefined,
})

/** What the blocks show beyond the doc, as plain data: card scans and frames, deck covers, share buttons. */
const blockData = ({ title, blocks }: WikiDoc, slug: string | undefined, html: DocHtml) => {
  const cards: NonNullable<WikiBlocksProps['cards']> = {}
  const decks: Record<string, WikiDeck> = {}
  const shares: NonNullable<WikiBlocksProps['shares']> = {}
  for (const block of blocks) {
    if (block.type === 'statistics-deck') decks[block.id] = withCovers(block.deck)
    if (block.type === 'cards')
      for (const { id } of block.cards) {
        // A card the lookup didn't name has no frame and stays neutral.
        const frame = html[frameKey(id)]
        cards[id] = { image: CARD_IMAGE_URL(id), frame: typeof frame === 'string' ? (frame as WikiCardFrame) : undefined }
      }
    if (block.type === 'figure' && block.share && slug)
      shares[block.id] = <ShareButtons url={`${articleShareUrl(slug)}#figure-${block.id}`} title={block.caption || title} label="Share figure" small />
  }
  return { cards, decks, shares }
}

type ArticleBlocksProps = {
  doc: WikiDoc
  /** From `renderDocHtml(doc)`. */
  html: DocHtml
  /** The article's address, which a figure's share buttons point at. Without it they don't show. */
  slug?: string
  /** Right after the opening paragraph, or first when the article opens with something else. */
  lead?: React.ReactNode
}

/** The article flow: the design system's `WikiBlocks` with this site's cards, decks and share buttons. */
export const ArticleBlocks = ({ doc, html, slug, lead }: ArticleBlocksProps) => (
  <WikiBlocks
    // Only what the blocks read: the whole doc would reach the browser.
    doc={{ blocks: doc.blocks, assets: doc.assets }}
    html={html}
    {...blockData(doc, slug, html)}
    afterLead={lead}
    className="max-w-none"
  />
)
