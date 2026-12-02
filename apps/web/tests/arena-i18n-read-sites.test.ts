import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * A converted label map is only converted if every read site goes through the
 * translator. The catalog guard checks that keys exist in both locales; it
 * cannot see a read site, so a page can pass it while rendering `arena.grade.good`
 * as literal text. This test reads the page and checks the call sites.
 */
const PAGE = join(process.cwd(), 'app', 'arena-3d', 'page.tsx')
const source = readFileSync(PAGE, 'utf8')
const lines = source.split('\n')

/** Reads of a converted map, as `NAME[...]`, excluding the map's own definition. */
function mapReads(name: string): { line: number; text: string }[] {
  const hits: { line: number; text: string }[] = []
  lines.forEach((text, i) => {
    if (!text.includes(`${name}[`)) return
    if (text.trimStart().startsWith(`const ${name}`) || text.includes(`Record<`)) return
    hits.push({ line: i + 1, text })
  })
  return hits
}

/** True when this read is translated, either on its line or the next one. */
function translated(index: number): boolean {
  const here = lines[index] ?? ''
  const next = lines[index + 1] ?? ''
  return here.includes('tr(') || next.includes('tr(')
}

describe('arena page label maps', () => {
  it('reads every converted map through the translator', () => {
    const offenders: string[] = []
    for (const name of ['GRADE_LABEL', 'STATE_LABEL']) {
      const reads = mapReads(name)
      // Positive control: the detector must see the reads that exist.
      expect(reads.length).toBeGreaterThan(0)
      for (const hit of reads) {
        // The helper returns a KEY on purpose; it is translated at its call site.
        if (hit.text.includes('function stateLabelKey') || hit.text.includes('in STATE_LABEL ?')) {
          if (hit.text.includes("'arena.state.review'")) continue
        }
        if (!translated(hit.line - 1))
          offenders.push(`${name} line ${hit.line}: ${hit.text.trim()}`)
      }
    }
    expect(offenders).toEqual([])
  })

  it('leaves no English due-date wording in the page', () => {
    expect(source).not.toContain("'due now'")
    expect(source).not.toContain('in ${mins}m')
    expect(source).not.toContain('in ${hours}h')
    expect(source).not.toContain('in ${days}d')
  })

  it('renders achievement badges from the label map, never from a transform of the id', () => {
    expect(source).not.toMatch(/replace\(\/\^arena_\//)
    expect(source).toContain('arenaAchievementLabelKey(')
  })
})
