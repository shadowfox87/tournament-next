'use client'

import { useState } from 'react'
import { twMerge } from 'tailwind-merge'
import { Alert, Button } from '@omega-hub/ds'
import { WIKI_PAD } from '@omega/wiki'
import type { Article } from '@utils/types'
import { docFromMarkdown, type WikiDoc } from '@utils/wiki-doc'
import { ArticleForm } from '../ArticleForm'
import { DocEditor } from './DocEditor'

/**
 * A Markdown article: the text form as before, plus a way into the block editor. Converting only
 * happens here in the browser; the article becomes a block article when the converted doc is saved.
 * `children` is the page heading, shown above the text form only (the block editor has its own bar).
 */
export const LegacyEditor = ({ article, children }: { article: Article; children?: React.ReactNode }) => {
  const [doc, setDoc] = useState<WikiDoc | null>(null)

  if (doc) return <DocEditor article={{ ...article, doc }} converted />

  return (
    <div className={twMerge('py-[clamp(24px,3vw,40px)]', WIKI_PAD)}>
      {children}
      <Alert
        className="mb-7 max-w-[80ch] items-center"
        action={
          <Button variant="secondary" size="sm" onClick={() => setDoc(docFromMarkdown(article.title, article.body))}>
            Convert to blocks
          </Button>
        }
      >
        This article is plain Markdown. Convert it to blocks to add images, galleries, cards, videos, FAQs and SEO settings.
      </Alert>
      <ArticleForm article={article} />
    </div>
  )
}
