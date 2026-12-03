import { readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PAGES_LITERAL_SEGMENTS, pageIdFromPath } from '@/server/handlers/pages/route'

const DIR = resolve(__dirname, '../app/api/pages')

describe('pageScope: fixed routes under /api/pages are not pages', () => {
  it('lists every fixed directory beside [id], and nothing else', () => {
    const fixed = readdirSync(DIR).filter(
      (n) => statSync(join(DIR, n)).isDirectory() && !n.startsWith('['),
    )
    expect([...PAGES_LITERAL_SEGMENTS].sort()).toEqual(fixed.sort())
  })

  it('reads a fixed route as no page, and a page id (with or without a sub-route) as that page', () => {
    for (const s of PAGES_LITERAL_SEGMENTS) expect(pageIdFromPath(`/api/pages/${s}`)).toBeNull()
    expect(pageIdFromPath('/api/pages')).toBeNull()
    expect(pageIdFromPath('/api/pages/abc')).toBe('abc')
    expect(pageIdFromPath('/api/pages/abc/grants')).toBe('abc')
  })
})
