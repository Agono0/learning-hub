import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Direction is carried by two things a class-name ratchet cannot see: an icon
 * that points somewhere, and an inline `left`/`right` that places a marker by
 * hand. Both are physical claims written in code, so an Arabic screen keeps the
 * English answer.
 *
 * The icon rule (LAN-004): an arrow or chevron that means "next", "back",
 * "open", "previous" or "continue" points along the reading direction, so it
 * carries `rtl:-scale-x-100` (the convention the readers, the breadcrumbs and
 * the block editor already use) or `rtl:rotate-180`. Icons that mean an object
 * rather than a direction - undo, redo, reply, a media transport control - are
 * not arrows about reading order and do not appear in this list.
 *
 * The inline rule: a marker positioned with `left:`/`right:` while the bar it
 * sits on fills by `width:` (which follows the inline start by itself) drifts
 * to the wrong end in Arabic. Physical coordinates that are the point of the
 * surface - a canvas node, a timeline axis, a chart x axis, a virtualised row
 * spanning the full width - are listed below with the reason.
 */

const WEB = join(__dirname, '../..')
const ROOTS = [join(WEB, 'src'), join(WEB, 'app')]

/** Arrows and chevrons whose meaning is a reading direction. */
const DIRECTIONAL_ICON = /<(ArrowLeft|ArrowRight|ChevronLeft|ChevronRight)\b[^>]*>/g
const MIRRORED = /rtl:(?:-scale-x-100|rotate-180)/

/** `style={{ ... left: ... }}` / `right:`, the hand-placed inset. */
const PHYSICAL_INSET = /\bstyle=\{\{[^}]*(?<![\w-])(?:left|right)\s*:/

/**
 * Surfaces whose geometry is physical on purpose. Each entry names the reason,
 * because a bare allowlist is a place findings go to die.
 */
const PHYSICAL_GEOMETRY: Record<string, string> = {
  'app/canvas/page.tsx': 'canvas item coordinates, stored in the document',
  'src/components/EpistemicNetworkStudio.tsx': 'projected SVD node coordinates',
  'src/components/databases/DatabaseTimeline.tsx':
    'a time axis, which runs left to right in both languages',
  'src/components/databases/DatabaseChart.tsx': 'a numeric x axis',
  'src/components/tasks/WindowedTaskList.tsx': 'a virtualised row pinned to both edges',
}

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (p.endsWith('.tsx')) out.push(p)
  }
  return out
}

const files = ROOTS.filter((r) => {
  try {
    return statSync(r).isDirectory()
  } catch {
    return false
  }
}).flatMap((r) => walk(r))

describe('navigation icons mirror with the reading direction (LAN-004)', () => {
  it('every arrow and chevron carries a direction flip', () => {
    const missing: string[] = []
    for (const file of files) {
      const key = relative(WEB, file).split('\\').join('/')
      const source = readFileSync(file, 'utf8')
      for (const match of source.matchAll(DIRECTIONAL_ICON)) {
        if (MIRRORED.test(match[0])) continue
        const line = source.slice(0, match.index).split('\n').length
        missing.push(`${key}:${line}: ${match[1]} does not flip in rtl`)
      }
    }
    expect(missing).toEqual([])
  })
})

describe('a hand-placed inset follows the inline axis', () => {
  it('no inline left/right outside a surface whose geometry is physical', () => {
    const found: string[] = []
    for (const file of files) {
      const key = relative(WEB, file).split('\\').join('/')
      if (PHYSICAL_GEOMETRY[key]) continue
      const lines = readFileSync(file, 'utf8').split('\n')
      lines.forEach((text, i) => {
        if (PHYSICAL_INSET.test(text)) found.push(`${key}:${i + 1}: ${text.trim().slice(0, 100)}`)
      })
    }
    expect(found).toEqual([])
  })

  it('every allowlisted surface still exists, so the list cannot rot', () => {
    const gone = Object.keys(PHYSICAL_GEOMETRY).filter((key) => {
      try {
        return !statSync(join(WEB, key)).isFile()
      } catch {
        return true
      }
    })
    expect(gone).toEqual([])
  })
})
