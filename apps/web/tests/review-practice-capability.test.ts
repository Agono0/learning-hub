/**
 * The practice route asks for the capability a card read needs (#3130, #2777).
 *
 * It answered with a card's front and back after `requirePrincipal(req)` and nothing else, so an
 * owner-issued key holding no read scope could fetch any card by id. The handler needs a database to
 * run, so this is a source check: the bare gate is gone and the capability named is one the catalog
 * declares.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const WEB = join(__dirname, '..')
const ROUTE = join(WEB, 'src', 'server', 'handlers', 'review', 'practice', 'route.ts')
const CATALOG = join(WEB, '..', '..', 'packages', 'core', 'src', 'workspace', 'capabilities.ts')

describe('review/practice', () => {
  it('asks for content.read and leaves no bare gate', () => {
    const text = readFileSync(ROUTE, 'utf8')
    expect(text).toContain("requirePrincipal(req, { capability: 'content.read' })")
    const code = text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => !line.startsWith('*') && !line.startsWith('//'))
    expect(code.filter((line) => /requirePrincipal\(req\)/.test(line))).toEqual([])
  })

  it('names a capability the catalog declares', () => {
    const catalog = readFileSync(CATALOG, 'utf8')
    expect(catalog).toMatch(/id: 'content\.read'/)
  })
})
