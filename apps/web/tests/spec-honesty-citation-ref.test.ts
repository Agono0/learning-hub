import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { en as supportEn } from '@learning-hub/core/i18n/catalogs/lanes/a16-support-surface'
import { citationRef } from '../src/lib/spec-honesty-ref'

/** A value that is not a sha, which the catalog spells as its word for an unknown state. */
const NOT_A_SHA = supportEn['support.state.unknown']

const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const page = readFileSync(join(WEB, 'app/diagnostics/spec-honesty/page.tsx'), 'utf8')

describe('spec honesty citation links', () => {
  it('pins a sha and falls back to main for anything else', () => {
    expect(citationRef('925a9e955879fc9e283aaba103c3bc0e43ac7974')).toBe(
      '925a9e955879fc9e283aaba103c3bc0e43ac7974',
    )
    expect(citationRef('925a9e9')).toBe('925a9e9')
    expect(citationRef(NOT_A_SHA)).toBe('main')
    expect(citationRef('')).toBe('main')
  })

  it('builds every link from the measured commit', () => {
    expect(page).toContain('${GITHUB}/${citationRef(commit)}/docs/product-spec/${path}#L${line}')
    expect(page.match(/commit=\{data\.commit\}/g)?.length).toBe(2)
  })
})

describe('spec honesty duplicates list', () => {
  it('is capped at 200 with the same showing-first note the dangling list has', () => {
    expect(page).toContain('data.duplicates.slice(0, 200).map(')
    expect(page).toContain('data.duplicates.length > 200')
    expect(page).toContain('total: data.duplicates.length')
  })
})
