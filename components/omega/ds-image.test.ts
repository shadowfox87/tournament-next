import { describe, expect, it } from 'vitest'
import { CARD_ART_URL, CARD_IMAGE_URL } from '@utils/const'
import { resolveImage } from './ds-image'

const ask = (src: string) => resolveImage({ src, slot: 'media', sizes: '(max-width: 680px) 100vw, 320px' })

describe('resolveImage', () => {
  it('gives public files, card arts and card scans their optimized sizes', () => {
    for (const src of ['/home-art.webp', CARD_ART_URL(1), CARD_IMAGE_URL(1)]) {
      expect(ask(src)?.srcSet).toContain(`/_next/image?url=${encodeURIComponent(src)}&w=640`)
      expect(ask(src)?.sizes).toBe('(max-width: 680px) 100vw, 320px')
    }
  })

  it('leaves alone what the optimizer refuses: other hosts, routes, its own URLs', () => {
    for (const src of ['https://i.ytimg.com/vi/x/hqdefault.jpg', '/statistics/infographic/tier-list', '/_next/image?url=%2Fx.png&w=640&q=75']) {
      expect(ask(src)).toBeNull()
    }
  })
})
