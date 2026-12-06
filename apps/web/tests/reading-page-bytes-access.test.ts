import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * The page-bytes route must ask for the reader capability before it reads a row.
 *
 * This is a source assertion on purpose: the check runs with no database and no session, and it
 * fails the moment the capability requirement is dropped from the handler.
 */
const SOURCE = readFileSync(
  new URL('../src/server/handlers/reading/page/route.ts', import.meta.url),
  'utf8',
)

describe('reading page bytes: the route declares the capability it needs', () => {
  it('requires the reader capability rather than a bare principal', () => {
    expect(SOURCE).toMatch(
      /requirePrincipal\(\s*req\s*,\s*\{\s*capability:\s*'reading\.read'\s*\}\s*\)/,
    )
  })

  it('has no bare requirePrincipal left in the handler', () => {
    expect(SOURCE).not.toMatch(/requirePrincipal\(\s*req\s*\)/)
  })
})
