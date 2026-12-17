import Image from 'next/image'
import './tournament.css'

/** The Omega mark behind a tournament page's head. Its parent is `relative`. */
export const PageMark = () => <Image src="/omega-mark.png" alt="" width={620} height={620} sizes="620px" aria-hidden className="ot-mark" />

/** What comes after the first fold, over the landing's art: it fades in under the fold and out further down. */
export const PageAfter = ({ children }: { children: React.ReactNode }) => (
  <div className="relative isolate">
    <div aria-hidden className="ot-bg">
      <Image src="/home-art.webp" alt="" fill sizes="100vw" />
    </div>
    {children}
  </div>
)
