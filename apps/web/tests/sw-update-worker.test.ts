/**
 * PWS-003 on the worker side.
 *
 * `sw.js` runs in a service worker with no module graph, so it is read as source
 * and pinned by property, the same way sw-cache-safety.test.ts does it. The
 * property here is the one the banner depends on: a new worker waits, and it
 * activates only on the message the page posts after the reader asks.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SKIP_WAITING } from '@learning-hub/core/platform/sw-update'

const src = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')

/** The body of one `self.addEventListener('<type>', ...)` handler. */
function handler(type: string): string {
  const start = src.indexOf(`self.addEventListener('${type}'`)
  expect(start).toBeGreaterThan(-1)
  const end = src.indexOf('self.addEventListener(', start + 1)
  return src.slice(start, end === -1 ? undefined : end)
}

describe('service worker update (PWS-003)', () => {
  it('does not activate itself on install', () => {
    const install = handler('install')
    // The old behaviour: a new worker took over open tabs mid-capture.
    expect(install).not.toMatch(/self\.skipWaiting\s*\(/)
    // It still precaches the offline page, so install is not a no-op.
    expect(install).toContain('OFFLINE_URL')
  })

  it('activates on the message the page posts, and on nothing else', () => {
    const message = handler('message')
    expect(message).toContain(`'${SKIP_WAITING}'`)
    expect(message).toMatch(/event\.waitUntil\(self\.skipWaiting\(\)\)/)
    // Exactly one place in the worker may call skipWaiting: this one.
    const calls = src.match(/self\.skipWaiting\s*\(/g) ?? []
    expect(calls).toHaveLength(1)
  })

  it('still claims open clients when it does activate', () => {
    // Claiming is what makes the reloaded page controlled by the new worker;
    // without it the reader reloads into the old one.
    expect(handler('activate')).toContain('self.clients.claim()')
  })
})
