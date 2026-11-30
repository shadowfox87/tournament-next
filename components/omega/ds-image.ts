import { getImageProps } from 'next/image'
import type { ImageResolver } from '@omega-hub/ds'
import { CARD_IMAGE_URL } from '@utils/const'
import { isAllowedSrc } from '@utils/wiki-src'

const CARD_SCANS = CARD_IMAGE_URL('').replace('.jpg', '')

/**
 * The design system's wiki images and MediaCards through Next's optimizer: the browser picks the size it needs.
 * Only sources `next.config.ts` allows: it throws on any other host. The rest load as they are.
 */
export const resolveImage: ImageResolver = ({ src, sizes }) => {
  if (!isAllowedSrc(src) && !src.startsWith(CARD_SCANS)) return null
  const { props } = getImageProps({ src, alt: '', fill: true, sizes, quality: 75 })
  return { src: props.src, srcSet: props.srcSet, sizes: props.sizes }
}
