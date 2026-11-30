/**
 * `next dev` on 5173, or on the next free port when that one is taken.
 *
 * Next's own retry is off once a port is set, and it only tries the wildcard address: on macOS that
 * succeeds even when another server (Vite, for one) holds [::1]:5173, and localhost then opens that server.
 * Extra arguments go to `next dev`; an explicit `-p` or `--port` is used as given.
 */
import { createServer } from 'node:net'

const FIRST_PORT = 5173
const ATTEMPTS = 20
const HOSTS = [undefined, '127.0.0.1', '::1']

const isFreeOn = (port, host) => new Promise((resolve, reject) => {
  const server = createServer()
  server.once('error', (error) => {
    if (error.code === 'EADDRINUSE') resolve(false)
    // No IPv6 loopback on this machine: nothing can be holding the port there.
    else if (error.code === 'EADDRNOTAVAIL' || error.code === 'EAFNOSUPPORT') resolve(true)
    else reject(error)
  })
  server.listen({ port, host }, () => server.close(() => resolve(true)))
})

async function findPort() {
  for (let port = FIRST_PORT; port < FIRST_PORT + ATTEMPTS; port++) {
    let free = true
    // One at a time: probing the addresses together would make them collide with each other.
    for (const host of HOSTS) free = free && await isFreeOn(port, host)
    if (free) return port
  }
  throw new Error(`No free port between ${FIRST_PORT} and ${FIRST_PORT + ATTEMPTS - 1}`)
}

const args = process.argv.slice(2)
if (!args.some((arg) => /^(-p|--port(=|$))/.test(arg))) {
  const port = await findPort()
  if (port !== FIRST_PORT) console.warn(`Port ${FIRST_PORT} is in use, using ${port} instead.`)
  args.unshift('-p', String(port))
}

// Runs the Next CLI in this process, so Ctrl+C and exit codes behave as they do with `next dev`.
process.argv.splice(2, Infinity, 'dev', ...args)
await import('next/dist/bin/next')
