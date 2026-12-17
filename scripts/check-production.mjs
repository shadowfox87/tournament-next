// Run with Node 24 against a private candidate or the public Hub.
import assert from 'node:assert/strict'

const origin = new URL(process.argv[2] ?? 'http://127.0.0.1:5173')
async function page(path) {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(30000) })
  const html = (await response.text()).replace(/<script\b[^>]*>.*?<\/script>/gs, '')
  assert.equal(response.status, 200, path)
  assert.doesNotMatch(html, /NEXT_HTTP_ERROR_FALLBACK|__next_error__|data-dgst="\d+"/)
  return html
}

const home = await page('/')
for (const marker of ['omega-wordmark.png', 'Studio Dice', 'mycard.moe', 'yugipedia.com']) {
  assert.ok(home.includes(marker), marker)
}

// Completed events have immutable match results. Compare player IDs, never labels.
const links = html => [...html.matchAll(/href="\/profile\/(\d+)"/g)].map(match => match[1])
const standings = links(await page('/tournament/1449'))
assert.equal(new Set(standings).size, 10)
assert.equal(standings.length, 11, 'Champion plus ten standings links')
const rounds = await page('/tournament/1449?tab=rounds')
// React can stream individual table cells out of order. Compare membership
// here and verify the ordered, hydrated rows and columns in the browser.
const participants = links(rounds)
assert.equal(participants.length, 52)
assert.deepEqual(new Set(participants), new Set(standings))
for (const id of new Set(standings)) assert.ok(participants.filter(p => p === id).length >= 2)
assert.equal(links(await page('/tournament/1444?tab=rounds')).length, 47)
assert.ok((await page('/profile/' + standings[0])).includes('<main'))
console.log('Hub branding, champion, standings, rounds, cross-table and profile passed')
