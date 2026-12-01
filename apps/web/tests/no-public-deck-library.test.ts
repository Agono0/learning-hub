/**
 * Decks are shared by link only (spec 10.102 NDL-001): no route enumerates decks across accounts.
 *
 * The absence is the contract, so this walks the API tree and fails if a listing surface appears,
 * and it checks the decks route reads a principal rather than answering a stranger.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const API_ROOT = join(__dirname, '..', 'app', 'api')

const routeFiles = (dir: string): string[] => {
  const out: string[] = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) out.push(...routeFiles(full))
    else if (entry === 'route.ts') out.push(full)
  }
  return out
}

const apiPath = (file: string) =>
  file
    .slice(API_ROOT.length)
    .replace(/\/route\.ts$/, '')
    .replace(/\\/g, '/')

const LISTING =
  /deck.*(library|browse|public|explore|discover|directory)|(library|browse|public|explore|discover|directory).*deck/i

describe('no public deck library (NDL-001.7)', () => {
  it('has no route that lists decks across accounts', () => {
    const offenders = routeFiles(API_ROOT)
      .map(apiPath)
      .filter((path) => LISTING.test(path))
    expect(offenders).toEqual([])
  })

  it('answers a deck list only for a known principal (NDL-001.3)', () => {
    // The app/api file is a shim, so the check reads the handler that actually answers.
    const source = readFileSync(
      join(__dirname, '..', 'src', 'server', 'handlers', 'decks', 'route.ts'),
      'utf8',
    )
    expect(source).toMatch(/requirePrincipal|principalFromRequest|resolvePrincipal|withRoute/)
  })
})
