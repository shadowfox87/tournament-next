/**
 * The profile bio: the small Markdown subset of PROFILE_API.md (paragraphs, bullets, bold, italic, strike, code, links).
 * Its own pipeline, apart from the wiki's in `remark.ts`: it allows no images, tables or headings (their text stays), and it
 * has no wiki imports, so the edit page's live preview doesn't ship the wiki renderer.
 */
import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import rehypeClassNames from 'rehype-class-names'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import rehypeStringify from 'rehype-stringify'
import { remarkBreaks } from './remark-breaks'

const TAGS = ['p', 'br', 'ul', 'ol', 'li', 'strong', 'em', 'del', 'code', 'pre', 'a']

/**
 * Only the subset's tags. An image would make every visitor's browser call a host the duelist picked (a tracking pixel),
 * and show a picture no moderator saw. Anything else is unwrapped: its text stays, the tag goes.
 */
export const BIO_SCHEMA = {
  ...defaultSchema,
  tagNames: TAGS,
  attributes: {
    '*': ['className'],
    a: ['href'],
    ol: ['start'],
  },
  protocols: { href: ['http', 'https'] },
  // A dropped tag's content stays, but never a script's or a style's.
  strip: ['script', 'style'],
  clobber: [],
}

const CLASSES = {
  p: 'mb-3 last:mb-0 text-[17px] leading-[1.55] text-omega-gray',
  strong: 'font-bold text-white',
  em: 'italic text-white',
  del: 'text-omega-gray-light',
  a: 'border-b border-omega-green text-omega-green hover:border-omega-magenta hover:text-omega-magenta',
  ul: 'mb-3 last:mb-0 list-none p-0',
  ol: 'mb-3 last:mb-0 list-decimal pl-5 marker:font-mono marker:text-omega-magenta',
  li: 'relative text-[17px] leading-[1.5] text-omega-gray [&+li]:mt-1.5',
  'ul > li': "pl-5.5 before:absolute before:left-0 before:top-[.62em] before:h-0.5 before:w-2.25 before:bg-omega-magenta before:content-['']",
  code: 'bg-white/10 px-1.5 py-px font-mono text-sm text-omega-green',
}

type HastNode = { type: string; tagName?: string; properties?: Record<string, unknown>; children?: HastNode[] }

/** User-written links to other sites: no ranking passed on (`ugc nofollow`), no `window.opener`, no referrer. */
const rehypeBioLinks = () => (tree: HastNode) => {
  const walk = (node: HastNode) => {
    if (node.tagName === 'a' && /^https?:/i.test(String(node.properties?.href ?? ''))) {
      node.properties = { ...node.properties, rel: ['ugc', 'nofollow', 'noopener', 'noreferrer'] }
    }
    node.children?.forEach(walk)
  }
  walk(tree)
}

/** Bio Markdown → sanitized HTML. The sanitizer runs before the link step, so `rel` is ours, never the duelist's. */
export const parseBio = async (markdownText: string) => {
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkBreaks)
    .use(remarkRehype)
    .use(rehypeSanitize, BIO_SCHEMA)
    .use(rehypeClassNames, CLASSES)
    .use(rehypeBioLinks)
    .use(rehypeStringify)
    .process(markdownText)
  return file.toString()
}

type MdNode = { type: string; value?: string; alt?: string; children?: MdNode[] }

/** The bio's words without the Markdown: for a meta description or a link preview. Collapsed whitespace, `max` characters. */
export const bioText = (markdownText: string, max = 160) => {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(markdownText) as MdNode
  const parts: string[] = []
  const walk = (node: MdNode) => {
    if (node.type === 'text' || node.type === 'inlineCode') parts.push(node.value ?? '')
    else if (node.type === 'image') return
    node.children?.forEach(walk)
    if (node.type === 'paragraph' || node.type === 'listItem' || node.type === 'heading') parts.push(' ')
  }
  walk(tree)
  const text = parts.join('').replace(/\s+/g, ' ').trim()
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}
