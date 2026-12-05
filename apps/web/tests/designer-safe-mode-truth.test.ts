/**
 * The safe-mode panel reports what it knows (#2604).
 *
 * Three access facts were literals in the designer - layoutAccess "edit", pageAccess "edit",
 * isOwner - plus two zero counts for the repair preview. A viewer in safe mode was told they were
 * the owner with edit rights, which is a permission claim the UI made and the server never granted;
 * and the repair preview promised it would remove nothing without anything having looked at the
 * layout. The panel now says it cannot verify access, and the counts come off the document.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { WIDGET_CATALOG, repairCounts } from '../src/components/designer/layout/widget-settings'

const known = WIDGET_CATALOG[0]!.id

describe('repairCounts', () => {
  it('counts widgets this version cannot render and placements holding settings', () => {
    const items = [
      { id: 'a', widget: known, config: {}, pos: {} },
      { id: 'b', widget: 'gone-in-this-version', config: {}, pos: {} },
      { id: 'c', widget: known, config: { title: 'Mine' }, pos: {} },
    ]
    expect(repairCounts(items)).toEqual({ unsupported: 1, nonDefault: 1 })
  })

  it('is zero only for a document with nothing to repair', () => {
    expect(repairCounts([])).toEqual({ unsupported: 0, nonDefault: 0 })
    // `repairCounts` reads the widget and its config, not the placement: an inline literal that
    // carries `id` and `pos` is an excess property, not a document the function takes.
    expect(repairCounts([{ widget: known, config: {} }])).toEqual({
      unsupported: 0,
      nonDefault: 0,
    })
  })
})

describe('the designer hands the panel no access it cannot verify', () => {
  const src = readFileSync(
    new URL('../src/components/designer/layout/LayoutDesigner.tsx', import.meta.url),
    'utf8',
  )

  it('asserts neither a mode nor an owner', () => {
    expect(src).not.toContain('layoutAccess="edit"')
    expect(src).not.toContain('pageAccess="edit"')
    expect(src).not.toContain('isOwner')
  })

  it('tells the panel the facts are unverified and counts the repairs from the document', () => {
    expect(src).toContain('accessVerified={false}')
    expect(src).not.toContain('unsupportedWidgets={0}')
    expect(src).not.toContain('nonDefaultConfigs={0}')
    expect(src).toContain('repairCounts(')
  })
})

describe('the panel refuses to name access it was not told about', () => {
  const panel = readFileSync(
    new URL('../src/components/designer/layout/panels/safe-mode-panel.tsx', import.meta.url),
    'utf8',
  )

  it('defaults to unverified and has a branch that says so', () => {
    expect(panel).toContain('accessVerified = false')
    expect(panel).toContain("t('designerPanels.safe.accessUnverified')")
  })
})
