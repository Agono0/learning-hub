/**
 * A theme carries its own print set (MKT-600 rules 2 to 7, ThemeDoc.print).
 *
 * The certificate's contrast check is the reason this exists. `checkPrintExport`
 * judges whatever print set it is handed, and until now no caller ever handed it a
 * theme's own set: the certificate page passed the neutral constant, so the check
 * could not fail from any app path. A theme's print set is what makes that check
 * mean something, and it is computed once at install rather than at print time -
 * a set derived at print time would clear the check by construction, because
 * `derivePrintSet` darkens every text role until it passes.
 *
 * What this file holds the install path to:
 *  - a stored design carries `print` (all six roles, all real colours) and
 *    `printVersion`, written when the design is created
 *  - editing a design recomputes the set and bumps `printVersion`
 *  - a stored set that is wrong makes the certificate's check fail, so the
 *    pipeline from storage to verdict is one a bad theme cannot pass quietly
 *  - a theme with no stored set resolves as "no print set" and says so, rather
 *    than silently printing on the neutral set while reading as checked
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  BUILTIN_DESIGNS,
  duplicateDesignSystem,
  printSetForDesign,
} from '@learning-hub/core/design-systems'
import {
  PRINT_ROLES,
  NEUTRAL_PRINT_SET,
  resolvePrintSet,
  type PrintSet,
} from '@learning-hub/core/design-tokens/print'
import { checkPrintExport } from '@learning-hub/core/design-tokens/print-check'
import {
  createDesign,
  designs,
  getDesign,
  initDb,
  updateDesign,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

function doc(id = 'my-theme', name = 'My theme') {
  return duplicateDesignSystem(BUILTIN_DESIGNS[0], id, name)
}

/** A stored set that is wrong on purpose: near-white text on white paper. */
const BAD_STORED: PrintSet = {
  ...NEUTRAL_PRINT_SET,
  'print.text': '#f2f2f2',
  'print.muted': '#efefef',
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-designs-print-')), 'designs.db') })
})
beforeEach(() => {
  db.delete(designs).run()
})

describe('a design stores its print set at install', () => {
  it('carries all six roles and a version when it is created', () => {
    const { design } = createDesign({ doc: doc() }, db)
    const stored = design as unknown as { print?: Record<string, string>; printVersion?: number }
    expect(stored.print, 'a created design must carry a print set').toBeTruthy()
    for (const role of PRINT_ROLES) {
      expect(stored.print?.[role], `${role} must be stored`).toMatch(/^#[0-9a-f]{6}$/i)
    }
    expect(stored.printVersion).toBe(1)
    // What is stored is what a reader gets back from the row, not just what the
    // create call returned.
    const row = getDesign('my-theme', db) as unknown as { print?: Record<string, string> }
    expect(row.print).toEqual(stored.print)
  })

  it("stores the design's own set, not the neutral one", () => {
    // The assertion a wrong value has to fail: six roles and a version are satisfied by
    // the neutral set too, so the stored value is compared to the derivation and checked
    // to differ from neutral.
    const { design } = createDesign({ doc: doc() }, db)
    const stored = design as unknown as { print: PrintSet }
    expect(stored.print).toEqual(printSetForDesign(doc()))
    expect(stored.print).not.toEqual(NEUTRAL_PRINT_SET)
  })

  it('recomputes the set and bumps the version when the design is edited', () => {
    createDesign({ doc: doc() }, db)
    const next = doc()
    const edited = { ...next, name: 'My theme, renamed' }
    const { design } = updateDesign('my-theme', { doc: edited }, db)
    const stored = design as unknown as { print?: Record<string, string>; printVersion?: number }
    expect(stored.printVersion).toBe(2)
    expect(stored.print).toBeTruthy()
  })

  it('stores a set that already clears the contrast minimum', () => {
    const { design } = createDesign({ doc: doc() }, db)
    const stored = design as unknown as { print: PrintSet }
    const verdict = checkPrintExport({
      print: stored.print,
      pairs: [
        { token: 'print.text', fg: stored.print['print.text'] },
        { token: 'print.muted', fg: stored.print['print.muted'] },
        { token: 'print.accent', fg: stored.print['print.accent'] },
      ],
    })
    expect(verdict.status).toBe('ok')
  })
})

describe('the certificate check bites on a bad stored set', () => {
  it('blocks when the stored set is wrong, so the check is not decorative', () => {
    const resolved = resolvePrintSet({ print: BAD_STORED, printVersion: 3 })
    expect(resolved.inherited).toBe(false)
    const verdict = checkPrintExport({
      print: resolved.print,
      pairs: [{ token: 'print.text', fg: resolved.print['print.text'] }],
    })
    expect(verdict.status).toBe('blocked')
    expect(verdict.issues.some((i) => i.code === 'contrast' && i.token === 'print.text')).toBe(true)
  })

  it('reports a theme with no stored set as having none, instead of a silent neutral', () => {
    const resolved = resolvePrintSet({ printVersion: 0 })
    expect(resolved.inherited).toBe(true)
    expect(resolved.note).toContain('neutral print set')
  })
})
