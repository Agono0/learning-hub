import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/**
 * A converted label map is only converted if every read site goes through the
 * translator. The catalog guard checks that keys exist in both locales; it
 * cannot see a read site, so a page can pass it while rendering `arena.grade.good`
 * as literal text. This test reads the page and checks the call sites.
 */
const PAGE = join(WEB, 'app', 'arena-3d', 'page.tsx')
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
  // A read wrapped across two lines still counts; the exact English reads this
  // page replaced are pinned by name in the last test.
  return here.includes('tr(') || next.includes('tr(')
}

describe('arena page label maps', () => {
  it('reads every converted map through the translator', () => {
    const offenders: string[] = []
    for (const name of ['GRADE_LABEL', 'STATE_LABEL', 'GUARDIANS', 'ARENA_MODIFIER_INFO']) {
      const reads = mapReads(name)
      // Positive control: the detector must see the reads that exist.
      expect(reads.length).toBeGreaterThan(0)
      for (const hit of reads) {
        // A read that yields a key on purpose is translated at its call site.
        if (/Key,?\s*$/.test(hit.text)) continue
        // A local bound to one entry is translated where the entry's keys are read.
        if (/^const \w+ = (GUARDIANS|ARENA_MODIFIER_INFO)\[/.test(hit.text.trim())) continue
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

  it('leaves no English read of the guardian and modifier tables in the page', () => {
    for (const bad of [
      '{info.name}',
      '{info.tagline}',
      '{modifier.name}',
      '{modifier.description}',
      '{todayModifier.name}',
      '{todayModifier.description}',
      '{guardianPreview.name}',
      '{guardianPreview.tagline}',
      '{guardian?.name',
    ])
      expect(source).not.toContain(bad)
  })
})
