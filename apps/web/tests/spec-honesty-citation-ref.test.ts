import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { en as supportEn } from '@learning-hub/core/i18n/catalogs/lanes/a16-support-surface'
import { SPEC_RECORD, SPEC_TREE, citationHref, citationRef } from '../src/lib/spec-honesty-ref'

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

  it('links a citation into the folder at the commit it was measured at', () => {
    expect(citationHref('925a9e9', '05-linking/a.md', 12)).toBe(
      `https://github.com/Agono0/learning-hub/blob/925a9e9/${SPEC_TREE}/05-linking/a.md#L12`,
    )
  })

  it('names the record instead of a dead folder when there is no commit to pin', () => {
    expect(citationHref(NOT_A_SHA, '05-linking/a.md', 12)).toBe(
      `https://github.com/Agono0/learning-hub/blob/main/${SPEC_RECORD}`,
    )
  })

  it('shows a citation as text, and builds no anchor into a folder that left main', () => {
    // The row says what the report said: the id it gave the citation, the path and the line.
    expect(page).toContain('{path}:{line}')
    expect(page).toContain('<CitationRow path={row.path} line={row.line} id={row.id} />')
    // Nothing on the page is a link into the folder, and the page does not build one.
    expect(page).not.toContain('<a ')
    expect(page).not.toContain(SPEC_TREE)
    expect(page).not.toContain('spec-honesty-ref')
    // The measured commit is still on the header, once, so a line number says which tree it is from.
    expect(page.match(/data\.commit/g)?.length).toBe(1)
  })
})

describe('spec honesty duplicates list', () => {
  it('is capped at 200 with the same showing-first note the dangling list has', () => {
    expect(page).toContain('data.duplicates.slice(0, 200).map(')
    expect(page).toContain('data.duplicates.length > 200')
    expect(page).toContain('total: data.duplicates.length')
  })
})
