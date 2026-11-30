// @vitest-environment happy-dom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { emptyDoc } from '@utils/wiki-doc'
import { SITE_URL } from '@utils/config'
import { DsProvider } from '@omega/ds-provider'
import { ArticleView } from './article-view'

afterEach(cleanup)

const doc = { ...emptyDoc(), title: 'Fire King' }

describe('ArticleView', () => {
  it('updates figure sharing after a slug change despite a stale SEO canonical', () => {
    const illustrated = {
      ...doc,
      seo: { canonical: '/wiki/old-title' },
      assets: { art: { id: 'art', src: '/art.jpg', width: 624, height: 624, alt: 'Dragon artwork' } },
      blocks: [{ id: 'dragon', type: 'figure', asset: 'art', align: 'wide', share: true }],
    } as typeof doc
    const { container, rerender } = render(<ArticleView doc={illustrated} slug="old-title" html={{}} />)
    const sharedUrls = () => Array.from(container.querySelectorAll('a[aria-label^="Share on"]'), (link) => decodeURIComponent(link.getAttribute('href')!))
    expect(sharedUrls()).toHaveLength(4)
    expect(sharedUrls().every((url) => url.includes(`${SITE_URL}/wiki/old-title#figure-dragon`))).toBe(true)

    rerender(<ArticleView doc={illustrated} slug="new-title" html={{}} />)
    expect(sharedUrls().every((url) => url.includes(`${SITE_URL}/wiki/new-title#figure-dragon`))).toBe(true)
    expect(sharedUrls().some((url) => url.includes('/wiki/old-title'))).toBe(false)
  })

  it('puts the lead right after the opening paragraph, even inside a longer block, in the article the bodyId names', () => {
    const opening = { ...doc, blocks: [{ id: 'one', type: 'text', md: 'x' }] } as typeof doc
    const html = { one: <><p id="opening" /><p id="next" /></> }
    const { container } = render(<ArticleView doc={opening} slug="fire-king" html={html} bodyId="wiki-body" lead={<div id="ad-video" />} />)
    const lead = container.querySelector('article#wiki-body #ad-video')
    expect(lead?.previousElementSibling?.querySelector('#opening')).toBeTruthy()
    expect(lead?.nextElementSibling?.querySelector('#next')).toBeTruthy()
  })

  it('puts the lead first when the article opens with something else', () => {
    const { container } = render(
      <ArticleView doc={doc} slug="fire-king" html={{}} bodyId="wiki-body" lead={<div id="ad-video" />} />,
    )
    expect(container.querySelector('article#wiki-body #ad-video')?.previousElementSibling).toBeNull()
  })

  it('marks this article in its hub instead of linking to it', () => {
    const links = {
      hub: { slug: 'fire', title: 'Fire decks', summary: '' },
      related: [],
      children: [
        { slug: 'fire-king', title: 'Fire King', summary: '' },
        { slug: 'fire-fist', title: 'Fire Fist', summary: '' },
      ],
    }
    const { container } = render(<ArticleView doc={doc} slug="fire-king" html={{}} links={links} />)
    expect(container.textContent).toContain("You're here")
    expect(container.querySelector('aside a[href="/wiki/fire-king"]')).toBeNull()
    expect(container.querySelector('aside a[href="/wiki/fire-fist"]')).not.toBeNull()
  })

  it('leaves the hub out for an article in none', () => {
    const { container } = render(<ArticleView doc={doc} slug="fire-king" html={{}} links={{ hub: null, related: [], children: [] }} />)
    expect(container.textContent).not.toContain('In this hub')
  })

  it('carries no ad hooks for the editor preview, which passes neither', () => {
    const { container } = render(<ArticleView doc={doc} slug="fire-king" html={{}} />)
    expect(container.querySelector('#ad-video')).toBeNull()
    expect(container.querySelector('#wiki-body')).toBeNull()
  })

  it('links a statistics deck to its own page in a new tab, with every cover through the optimizer', () => {
    const deck = { key: '115>482', name: 'Sky Striker / Angelechy', ladder: 'genesys', faces: [1, 2] }
    const { container } = render(
      <DsProvider><ArticleView doc={{ ...doc, blocks: [{ id: 'deck', type: 'statistics-deck', deck, caption: 'Two covers.' }] } as typeof doc} slug="x" html={{}} /></DsProvider>,
    )
    const link = container.querySelector('article a[href="/statistics/archetypes/115%3E482?ladder=genesys"]')
    expect(link?.getAttribute('target')).toBe('_blank')
    const covers = Array.from(link!.querySelectorAll('img'), (img) => img.getAttribute('srcset'))
    expect(covers).toHaveLength(2)
    expect(covers.every((src) => src?.startsWith('/_next/image?'))).toBe(true)
    expect(container.textContent).toContain('Two covers.')
  })

  it('shows the answers our own pipeline rendered, not the Markdown source', () => {
    const { container } = render(
      <ArticleView
        doc={{ ...doc, blocks: [{ id: 'faq', type: 'faq', items: [{ q: 'Why?', md: '**source**' }] }] } as typeof doc}
        slug="x"
        html={{ 'faq:0': <p id="answer">Rendered</p> }}
      />,
    )
    expect(container.querySelector('details[open] #answer')?.textContent).toBe('Rendered')
    expect(container.textContent).not.toContain('source')
  })
})
