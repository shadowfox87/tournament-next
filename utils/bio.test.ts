import { describe, expect, it } from 'vitest'
import { bioText, parseBio } from './bio'

describe('parseBio', () => {
  it('keeps the subset: emphasis, lists, code and links', async () => {
    const html = await parseBio('**GG** _wp_ ~~no~~ `code`\n\n- one\n- two\n\n[site](https://a.b) [deck](/decks/1)')
    expect(html).toContain('<strong')
    expect(html).toContain('<em')
    expect(html).toContain('<del')
    expect(html).toContain('<code')
    expect(html).toContain('<li')
    expect(html).toMatch(/<a [^>]*href="https:\/\/a\.b"/)
  })

  it('never loads an image from the duelist’s host', async () => {
    const html = await parseBio('hi ![p](https://evil.example/p.gif)')
    expect(html).not.toContain('<img')
    expect(html).not.toContain('evil.example')
  })

  it('unwraps tags outside the subset but keeps their text', async () => {
    const html = await parseBio('# Big\n\n| a |\n|---|\n| b |')
    expect(html).not.toMatch(/<h1|<table/)
    expect(html).toContain('Big')
  })

  it('marks links to other sites as user content and drops unsafe ones', async () => {
    const html = await parseBio('[x](https://a.b) [y](/wiki/z) [z](javascript:alert(1))')
    expect(html).toMatch(/<a href="https:\/\/a\.b"[^>]* rel="ugc nofollow noopener noreferrer"/)
    expect(html).toMatch(/<a href="\/wiki\/z"(?![^>]*rel=)[^>]*>/)
    expect(html).not.toContain('javascript')
  })

  it('accepts autolinks', async () => {
    expect(await parseBio('<https://twitch.tv/x>')).toMatch(/href="https:\/\/twitch\.tv\/x"/)
  })
})

describe('bioText', () => {
  it('drops the Markdown and images, and joins blocks with spaces', () => {
    expect(bioText('**GG** — see [my vods](https://a.b)\n\n- one\n- two ![p](https://x.y/p.png)')).toBe('GG — see my vods one two')
  })

  it('cuts long bios', () => {
    expect(bioText('word '.repeat(100), 20)).toMatch(/^.{1,20}$/)
    expect(bioText('word '.repeat(100), 20).endsWith('…')).toBe(true)
  })
})
