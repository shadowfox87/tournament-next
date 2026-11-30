/** Where wiki images come from. Apart from `wiki-doc`, which brings the Markdown pipeline: every page loads this. */

/** Public base of uploaded images (the API's `S3_PUBLIC_URL`), no trailing slash. Empty: uploads off. */
export const UPLOADS_URL = (process.env.NEXT_PUBLIC_UPLOADS_URL ?? '').replace(/\/+$/, '')

/** An uploaded wiki image: our bucket's `wiki_assets/` folder, never another host. */
export const isWikiUpload = (src: string) => UPLOADS_URL !== '' && src.startsWith(`${UPLOADS_URL}/wiki_assets/`)

/**
 * Where a wiki image may live: files in `public/`, card arts, and the wiki's own uploads folder. The server refuses
 * anything else. A route of this site is not a file: the image optimiser would run it for readers, and
 * `/statistics/infographic/*` takes ~33 s on production, in the process that serves the site.
 */
const ALLOWED_SRC = [
  /^\/(?!\/)[^?#]*\.(?:png|jpe?g|webp|avif|gif)$/i,
  /^https:\/\/ygopro\.online\/assets\/card-arts\//,
]

export const isAllowedSrc = (src: string) => isWikiUpload(src) || ALLOWED_SRC.some((pattern) => pattern.test(src))
