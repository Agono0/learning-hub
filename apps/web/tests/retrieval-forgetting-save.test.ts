import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Saving an audit writes one history row. The button must not allow a second write for the same
 * audit, the note must not outlive the window or deck it described, and the history panel must
 * show the row that was just written.
 */
const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const src = readFileSync(join(WEB, 'app/retrieval-forgetting/page.tsx'), 'utf8')

describe('retrieval forgetting save', () => {
  it('disables Save once the audit is saved', () => {
    expect(src).toContain('disabled={busy || !data || saved}')
  })

  it('clears the saved note when the window or the deck changes', () => {
    expect(src).toMatch(/setSaved\(false\)\s*\n\s*\}, \[windowDays, deckId\]\)/)
  })

  it('reloads after every write, save included', () => {
    expect(src).not.toContain('else await load()')
    expect(src).toMatch(/else setSaved\(false\)\s*\n\s*await load\(\)/)
  })
})
