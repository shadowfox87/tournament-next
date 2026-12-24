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
assert.ok(home.includes('href="/calendar"'), 'Homepage links to the public calendar')
const calendar = await page('/calendar?month=2026-12')
assert.match(calendar, /Tournament calendar/i)
assert.ok(calendar.includes('/calendar?month=2026-11') && calendar.includes('/calendar?month=2027-01'), 'Public month controls')
assert.match(calendar, /aria-label="[^"]+ [1-9]\d* tournaments?"/i, 'Event days without sign-in')
console.log('Public calendar, populated dates and month controls passed')
const downloads = await page('/download')
const release = 'https://github.com/duelists-unite/omega-releases/releases'
assert.ok(home.includes('href="/download"'), 'Homepage links to the download page')
assert.ok(downloads.includes(`href="${release}/tag/Latest"`), 'Direct link to the GitHub release')
assert.ok(downloads.includes('href="/wiki/omega-install-guide"'), 'Installation guide')
for (const file of ['Omega_Installer-Windows.exe', 'linux-x64.zip', 'Omega_Launcher-Mac.dmg', 'android.apk', 'ios.ipa']) {
  assert.ok(downloads.includes(`href="${release}/download/Latest/${file}"`), file)
}
console.log('Download page, GitHub release and five platform links passed')
for (const marker of ['omega-wordmark.png', 'Studio Dice', 'mycard.moe', 'yugipedia.com']) {
  assert.ok(home.includes(marker), marker)
}

// Completed events have immutable match results. Compare player IDs, never labels.
const links = html => [...html.matchAll(/href="\/profile\/(\d+)"/g)].map(match => match[1])
const event = await page('/tournament/1449')
assert.equal((event.match(/data-pick="/g) ?? []).length, 10)
assert.ok(event.includes('/wiki/card/'), 'Registered decks link to wiki cards')
const standings = links(event)
assert.equal(new Set(standings).size, 10)
assert.ok(standings.length >= 23, 'Podium, standings and ten registered decks')
const rounds = await page('/tournament/1449?tab=rounds')
// React can stream individual table cells out of order. Compare membership
// here and verify the ordered, hydrated rows and columns in the browser.
const participants = links(rounds)
assert.ok(participants.length >= 54)
assert.deepEqual(new Set(participants), new Set(standings))
for (const id of new Set(standings)) assert.ok(participants.filter(p => p === id).length >= 2)
assert.ok(links(await page('/tournament/1444?tab=rounds')).length >= 49)
assert.match(await page('/wiki/card/46986414'), /Dark Magician/i)
assert.match(await page('/wiki'), /Omega Wiki/i)
assert.match(await page('/tournaments'), /Tournaments/i)
assert.ok((await page('/profile/' + standings[0])).includes('<main'))
console.log('Hub branding, champion, standings, rounds, cross-table and profile passed')
