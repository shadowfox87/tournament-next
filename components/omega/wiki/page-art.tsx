import Image from 'next/image'

/** The wiki's background art, fading out behind the top of an `.ar-after`. */
export const PageArt = () => (
  <div aria-hidden className="ar-bg">
    <Image src="/home-art.webp" alt="" fill sizes="100vw" />
  </div>
)
