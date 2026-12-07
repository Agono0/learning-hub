import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { en as supportEn } from '@learning-hub/core/i18n/catalogs/lanes/a16-support-surface'
import { SPEC_RECORD, citationHref, citationRef } from '../src/lib/spec-honesty-ref'

/** A value that is not a sha, which the catalog spells as its word for an unknown state. */
const NOT_A_SHA = supportEn['support.state.unknown']

const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const page = readFileSync(join(WEB, 'app/diagnostics/spec-honesty/page.tsx'), 'utf8')

/**
 * The page used to link every citation into `docs/product-spec` at the commit it was measured at.
 * That folder left main in `97ddee9`, so every row was a 404 and a row now names itself instead of
 * opening. `citationHref` still builds that link and no longer has a reader on the page: whether the
 * module stays in the tree is the owner's follow-up, not this change's, so its fallback is still
 * tested here and the page is tested for the thing it now does.
 */
describe('spec honesty citation ref', () => {
  it('pins a sha and falls back to main for anything else', () => {
    expect(citationRef('925a9e955879fc9e283aaba103c3bc0e43ac7974')).toBe(
      '925a9e955879fc9e283aaba103c3bc0e43ac7974',
    )
    expect(citationRef('925a9e9')).toBe('925a9e9')
    expect(citationRef(NOT_A_SHA)).toBe('main')
    expect(citationRef('')).toBe('main')
  })

  it('names the record instead of a dead folder when there is no commit to pin', () => {
    expect(citationHref(NOT_A_SHA, '05-linking/a.md', 12)).toBe(
      `https://github.com/Agono0/learning-hub/blob/main/${SPEC_RECORD}`,
    )
  })
})

describe('spec honesty citation rows', () => {
  it('shows the path and the line a citation names', () => {
    expect(page).toContain('{path}:{line}')
    expect(page).toContain('{id}')
  })

  it('renders no anchor and builds no href, so no row is a dead link', () => {
    expect(page).not.toContain('<a')
    expect(page).not.toContain('href')
    expect(page).not.toContain('citationHref')
  })

  it('passes no commit into a row, and keeps the measured commit on the header', () => {
    expect(page).not.toContain('commit={data.commit}')
    expect(page).toContain('data.commit.slice(0, 7)')
  })
})

describe('spec honesty duplicates list', () => {
  it('is capped at 200 with the same showing-first note the dangling list has', () => {
    expect(page).toContain('data.duplicates.slice(0, 200).map(')
    expect(page).toContain('data.duplicates.length > 200')
    expect(page).toContain('total: data.duplicates.length')
  })
})
