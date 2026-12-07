'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Script from 'next/script'
import { GTM_SCRIPT_URL } from '@utils/gtm'
import { NITROPAY_SCRIPT_URL } from '@utils/nitro-ads.const'

/**
 * Pages no third-party script may see. /admin shows one-time API keys and staff data, and GTM can
 * load any tag (session replay included) from its container without a deploy here.
 */
const PRIVATE = /^\/admin(\/|$)/
export const isPrivatePage = (pathname: string) => PRIVATE.test(pathname)

/** Scripts that stay in the page once loaded: neither GTM nor Nitro can be unloaded. */
const THIRD_PARTY = [GTM_SCRIPT_URL, NITROPAY_SCRIPT_URL]
const hasThirdParty = () => THIRD_PARTY.some((src) => document.querySelector(`script[src="${src}"]`) !== null)

/**
 * gtm.js everywhere but private pages. A client navigation into one from a page that already loaded
 * GTM or Nitro reloads it: the server render of a private page carries neither, so it starts clean.
 * The consent bootstrap in <head> stays: it only fills `window.dataLayer`, which nothing reads
 * without gtm.js.
 */
export const Gtm = () => {
  const pathname = usePathname()
  const privatePage = isPrivatePage(pathname)

  useEffect(() => {
    if (privatePage && hasThirdParty()) window.location.reload()
  }, [privatePage])

  return privatePage ? null : <Script id="gtm" src={GTM_SCRIPT_URL} strategy="afterInteractive" />
}
