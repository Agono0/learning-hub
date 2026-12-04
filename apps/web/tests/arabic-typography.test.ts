import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Arabic typography lock (docs/ui-typography.md).
 *
 * The Arabic interface used to render in whatever Arabic face the device had,
 * because none of the bundled Latin faces covers the script, and it inherited
 * the Latin tracking and leading on top of that. This test is the ratchet that
 * keeps the fix in place: a bundled Arabic face, a family rule that reaches
 * every element, no tracking in RTL, and Arabic leading on prose and headings.
 *
 * It reads source rather than rendering, like the token locks beside it.
 */

const here = dirname(fileURLToPath(import.meta.url))
const WEB = pathResolve(here, '..')
const css = readFileSync(join(WEB, 'app/globals.css'), 'utf8')
const layout = readFileSync(join(WEB, 'app/layout.tsx'), 'utf8')

describe('Arabic typography', () => {
  it('bundles an Arabic face and exposes it as --font-arabic', () => {
    expect(layout).toMatch(/IBM_Plex_Sans_Arabic/)
    expect(layout).toMatch(/variable:\s*'--font-arabic'/)
    expect(layout).toMatch(/subsets:\s*\['arabic'/)
    // Every weight the interface asks for is bundled, so nothing is synthesised.
    for (const weight of ['400', '500', '600', '700']) {
      expect(layout).toContain(`'${weight}'`)
    }
    // The variable has to reach <html>, or no rule below can resolve it.
    expect(layout).toMatch(/\$\{arabic\.variable\}/)
  })

  it('routes Arabic text through the bundled face', () => {
    // The family now comes from --lh-arabic-face (THM-004's per-device choice),
    // with the bundled Plex face as the fallback before the applier runs.
    expect(css).toMatch(
      /:lang\(ar\)[^{]*\{[^}]*font-family:\s*var\(--lh-arabic-face,\s*var\(--font-arabic\)\)/,
    )
  })

  it('removes letter-spacing in RTL documents', () => {
    expect(css).toMatch(/\[dir='rtl'\]\s*\*\s*\{[^}]*letter-spacing:\s*0/)
  })

  it('gives Arabic prose more leading than Latin, and headings less than prose', () => {
    // Leading is a variable now, per face (THM-004 rule 3). The fallback in
    // each rule is the number to hold to: it is what renders before the
    // applier writes the chosen face's leading.
    const prose =
      /:lang\(ar\)[^{]*:where\(p,[^)]*\)\s*\{[^}]*line-height:\s*var\(--lh-arabic-leading,\s*([0-9.]+)\)/
    const heading =
      /:lang\(ar\)[^{]*:where\(h1,[^)]*\)\s*\{[^}]*line-height:\s*var\(--lh-arabic-heading,\s*([0-9.]+)\)/
    const proseLead = Number(prose.exec(css)?.[1])
    const headingLead = Number(heading.exec(css)?.[1])
    expect(proseLead).toBeGreaterThan(1.6)
    expect(headingLead).toBeGreaterThan(1.2)
    expect(headingLead).toBeLessThan(proseLead)
  })
})
