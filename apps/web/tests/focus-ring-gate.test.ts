/**
 * A visible focus ring is always present (spec 25/12 PLAT-171 rule 4): a bordered
 * control that drops the browser outline must bring its own focus style.
 * Borderless inline editors, caret-only fields and tabIndex=-1 containers are
 * listed below on purpose.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOTS = [join(__dirname, '../src'), join(__dirname, '../app')]
const FOCUS_STYLE = /focus(-visible|-within)?:(ring|border|shadow|bg|outline-(?!none))/
/** Files where the outline is removed on a container or a borderless caret-only field. */
const EXEMPT = new Set([
  'ui/AccessibleFlashcard.tsx',
  'ui/KeyboardNavGroup.tsx',
  'ui/WorldCanvas.tsx',
  'ui/Sheet.tsx',
  'ui/Modal.tsx',
  'components/ui/dialog.tsx',
  'components/ui/alert-dialog.tsx',
  'components/ui/dropdown-menu.tsx',
  'components/CommandPalette.tsx',
  'components/notes/QuickSwitcher.tsx',
  'components/pages/editor/LivePreviewEditor.tsx',
  'app/review/page.tsx',
  'app/canvas/page.tsx',
])

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (p.endsWith('.tsx')) out.push(p)
  }
  return out
}

describe('focus ring gate (spec 25/12 PLAT-171)', () => {
  it('no bordered control removes its outline without a focus style', () => {
    const bad: string[] = []
    for (const root of ROOTS) {
      for (const file of walk(root)) {
        const rel = file.split(/[\\/](?:src|app)[\\/]/)[1] ?? file
        const key = file.includes('/app/') && !file.includes('/src/') ? `app/${rel}` : rel
        if (EXEMPT.has(key)) continue
        readFileSync(file, 'utf8')
          .split('\n')
          .forEach((line, i) => {
            if (/outline-none/.test(line) && /\bborder\b/.test(line) && !FOCUS_STYLE.test(line)) {
              bad.push(`${key}:${i + 1}`)
            }
          })
      }
    }
    expect(bad).toEqual([])
  })
})
