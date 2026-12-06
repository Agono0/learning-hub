import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { sourceHref } from '@/lib/source-link'

/**
 * A saved source's url reaches a browser as a link on `/sources`. Neither writer checks its scheme:
 * `/api/capture/sources` takes any string, and the markdown branch of `/api/reading/ingest` took any
 * string too. The list now renders through `safeHref`, and both branches of the ingest handler check
 * the scheme the `url` branch always checked, so a stored `javascript:` or `data:` value can never
 * become a live link. The two source checks at the end keep it that way if either side is edited back.
 */
const WEB = pathResolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = (rel: string): string => readFileSync(join(WEB, rel), 'utf8')

describe('a saved source url', () => {
  it('keeps an http or https address as it was written', () => {
    expect(sourceHref('https://example.com/paper.pdf')).toBe('https://example.com/paper.pdf')
    expect(sourceHref('HTTP://example.com')).toBe('HTTP://example.com')
    expect(sourceHref('  https://example.com/a  ')).toBe('https://example.com/a')
  })

  it('refuses a javascript or data address', () => {
    expect(sourceHref('javascript:alert(1)')).toBeNull()
    expect(sourceHref('data:text/html,<script>alert(1)</script>')).toBeNull()
    expect(sourceHref('vbscript:msgbox(1)')).toBeNull()
  })

  it('refuses an address with no host or no scheme', () => {
    expect(sourceHref('example.com/paper')).toBeNull()
    expect(sourceHref('/paper.pdf')).toBeNull()
    expect(sourceHref('')).toBeNull()
    expect(sourceHref(null)).toBeNull()
    expect(sourceHref(undefined)).toBeNull()
  })
})

describe('the two paths that can put a source url in front of a browser', () => {
  it('the list renders through the guard, not the raw value', () => {
    const page = read('app/sources/page.tsx')
    expect(page).toContain('sourceHref(s.url)')
    expect(page).not.toContain('href={s.url}')
  })

  it('the ingest markdown branch checks the scheme the url branch checks', () => {
    const route = read('src/server/handlers/reading/ingest/route.ts')
    const markdown = route.slice(route.indexOf("mode: z.literal('markdown')"))
    expect(markdown).toContain('/^https?:\\/\\//i.test(u)')
  })
})
