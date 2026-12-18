import { usePathname } from 'next/navigation'
import { useAuth } from '@contexts/auth/auth.context'
import type { AuthUser } from '@utils/auth'

/** `rail`: tool pages, which have fixed bottom panels of their own. `all`: every other format too. */
export type AdsMode = 'none' | 'rail' | 'all'

/** Pages with a `video-nc` player in the content, where the floating outstream player stays off. */
const VIDEO_PAGES = [/^\/wiki\/(card\/)?[^/]+\/?$/, /^\/statistics\/?$/]

/** A wiki article: `/wiki/[slug]`, whose page keeps its 1280px column where the others narrow for the rails. */
const ARTICLE_PAGE = /^\/wiki\/[^/]+\/?$/

/** An /auth/me without `isVip` predates the field: treat it as VIP rather than risk ads for one. */
export const vip = (user: AuthUser | null | undefined) => !!user && user.isVip !== false

// No ads or donation pitches, including the server render before session resolution.
export const adsMode = (_user: AuthUser | null | undefined, _pathname: string): AdsMode => 'none'
export const adsLayout = adsMode
export const promoVisible = (_user: AuthUser | null | undefined): boolean => false
export const promoLayout = promoVisible

export const isVideoPage = (pathname: string): boolean => VIDEO_PAGES.some((re) => re.test(pathname))

export const isArticlePage = (pathname: string): boolean => ARTICLE_PAGE.test(pathname)

export const useAdsMode = (): AdsMode => adsMode(useAuth().user, usePathname())

export const useAdsLayout = (): AdsMode => adsLayout(useAuth().user, usePathname())

export const usePromoLayout = (): boolean => promoLayout(useAuth().user)
