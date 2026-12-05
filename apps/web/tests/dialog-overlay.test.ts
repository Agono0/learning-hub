import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * The second half of the dialog contract, next to `dialog-focus-trap.test.ts`.
 *
 * A `FocusTrap` keeps the Tab key inside the panel. It does not stop a screen reader's virtual
 * cursor from reading the page behind the dialog, and it does not stop the page from scrolling
 * under it. Both come from `useModalOverlay` (or from `<Modal>` / `<Sheet>`, which call the same
 * `lockOverlayScroll` + `inertBackground` helpers). A dialog with a trap and no overlay effects is
 * half a dialog: fine for a sighted keyboard user, broken for a screen reader user.
 *
 * The baseline lists the dialogs that predate this check and may only shrink.
 */
const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const BASELINE: string[] = JSON.parse(
  readFileSync(join(__dirname, 'dialog-overlay-baseline.json'), 'utf8'),
)

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (p.endsWith('.tsx')) out.push(p)
  }
  return out
}

const OVERLAY = /useModalOverlay|inertBackground/

describe('dialog overlay effects (16.53)', () => {
  const dialogs = walk(join(WEB, 'src')).filter((file) =>
    readFileSync(file, 'utf8').includes('aria-modal="true"'),
  )

  it('every dialog marks the background inert and locks scroll, or is listed in the baseline', () => {
    const missing = dialogs
      .filter((file) => !OVERLAY.test(readFileSync(file, 'utf8')))
      .map((file) => relative(WEB, file).split('\\').join('/'))
      .sort()
    expect(missing).toEqual([...BASELINE].sort())
  })

  it('the baseline only shrinks', () => {
    expect(BASELINE.length).toBeLessThanOrEqual(2)
  })
})
