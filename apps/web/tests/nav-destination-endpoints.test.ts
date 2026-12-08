/**
 * The nav destination report stays in step with the tree (#6794).
 *
 * `scripts/nav-destination-endpoints.mjs` reads every nav destination's page, everything that page
 * imports inside `apps/web`, every `/api` literal in those files, and each endpoint's handler for
 * `allowMember: true`. The committed report is that output; this test is the comparison, so the
 * report cannot describe a tree that no longer exists.
 *
 * It asserts nothing about who *should* see a destination. The report is an approximation of a
 * runtime sweep that is not in this tree, and the two error directions it names - a URL built in
 * code, a shared component reached from many pages - are why it is not wired to the nav. The last
 * two assertions are there so a broken scan cannot read as a verdict: a row that found no endpoint,
 * or that saw a literal it could not resolve, has to say so.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'

type Endpoint = { path: string; handler: string | null; memberAdmitted: boolean | null }
type Row = {
  href: string
  page: string | null
  verdict: 'all-refuse' | 'mixed' | 'all-admit' | 'unknown-admission' | 'unresolved' | 'no-page'
  refusing?: number
  admitting?: number
  unknownAdmission?: number
  endpoints: Endpoint[]
  dynamicLiterals: number
  likelyFalseNegative: boolean
  note?: string
}
type Report = { destinations: number; totals: Record<string, number>; rows: Row[] }

const HERE = fileURLToPath(new URL('.', import.meta.url))
const WEB = resolve(HERE, '..')
const ROOT = resolve(WEB, '../..')
const REPORT = resolve(WEB, 'tests/fixtures/nav-destination-endpoints.json')
const DESTINATIONS = resolve(WEB, 'tests/fixtures/nav-public-destinations.json')

const committed = JSON.parse(readFileSync(REPORT, 'utf8')) as Report
let fresh: Report

beforeAll(async () => {
  const module = (await import(
    pathToFileURL(resolve(ROOT, 'scripts/nav-destination-endpoints.mjs')).href
  )) as { scan: () => Report }
  fresh = module.scan()
})

describe('the nav destination report', () => {
  it('matches what the scan reads from the tree today', () => {
    expect(fresh).toEqual(committed)
  })

  it('has one row per nav destination, and no row for anything else', () => {
    const destinations = JSON.parse(readFileSync(DESTINATIONS, 'utf8')) as string[]
    expect(committed.rows.map((row) => row.href).sort()).toEqual([...destinations].sort())
    expect(committed.destinations).toBe(destinations.length)
  })

  it('never gives a verdict to a row that found nothing', () => {
    const withVerdict = committed.rows.filter((row) =>
      ['all-refuse', 'mixed', 'all-admit', 'unknown-admission'].includes(row.verdict),
    )
    for (const row of withVerdict) {
      expect(row.endpoints.length, `${row.href} claims ${row.verdict} with no endpoint`).toBeGreaterThan(0)
    }
  })

  it('says so on every row that could be a false negative', () => {
    for (const row of committed.rows) {
      if (!row.likelyFalseNegative) continue
      expect(row.note, `${row.href} is flagged likelyFalseNegative with no note`).toBeTruthy()
    }
    // And the flag is not decorative: a row with a literal it could not resolve carries it.
    for (const row of committed.rows) {
      if (row.dynamicLiterals > 0) expect(row.likelyFalseNegative).toBe(true)
    }
  })
})
