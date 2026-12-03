import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Every dialog that declares `aria-modal` must contain the keyboard focus, otherwise Tab walks
 * straight out of the dialog into the page behind it, which the dialog pattern forbids and a
 * screen reader user cannot recover from without closing the dialog (spec 16.53 focus management,
 * LNS-003). `FocusTrap` is the shared boundary. The baseline lists the dialogs that predate this
 * check and may only shrink: convert one, delete its line here.
 */
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const BASELINE: string[] = JSON.parse(
  readFileSync(join(__dirname, 'dialog-focus-trap-baseline.json'), 'utf8'),
)

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (p.endsWith('.tsx')) out.push(p)
  }
  return out
}

describe('dialog focus containment (16.53)', () => {
  const dialogs = walk(join(WEB, 'src')).filter((file) =>
    readFileSync(file, 'utf8').includes('aria-modal="true"'),
  )

  it('finds the dialogs', () => {
    expect(dialogs.length).toBeGreaterThan(5)
  })

  it('every dialog either traps focus or is listed in the baseline', () => {
    const uncontained = dialogs
      .filter((file) => !readFileSync(file, 'utf8').includes('FocusTrap'))
      .map((file) => relative(WEB, file).split('\\').join('/'))
      .sort()
    expect(uncontained).toEqual([...BASELINE].sort())
  })

  it('the baseline only shrinks', () => {
    // One entry left: AppShell's phone MoreSheet, fixed on the shell branch that owns that file.
    expect(BASELINE.length).toBeLessThanOrEqual(1)
  })
})
