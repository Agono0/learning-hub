/**
 * The design editor does not drop edits silently (#2603).
 *
 * Opening another design, copying a built-in or starting a new document all replace the document in
 * place, and they did it without a word; nothing guarded the tab either, although the settings page
 * has carried `UnsavedChanges` for exactly this. The editor now renders that same component (the
 * warning, the reset, the beforeunload guard) and sends every switch through one guard.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const src = readFileSync(
  new URL('../src/components/marketplace/DesignEditor.tsx', import.meta.url),
  'utf8',
)

describe('the design editor', () => {
  it('renders the shared unsaved-changes warning rather than a second one', () => {
    expect(src).toContain("from '@/components/settings/UnsavedChanges'")
    expect(src).toContain('<UnsavedChanges')
    expect(src).toContain('onReset={resetToLoaded}')
  })

  it('sends every document switch through the guard', () => {
    expect(src).toContain('function requestSwitch')
    expect(src).not.toContain('onClick={startNew}')
    expect(src).not.toMatch(/onClick=\{\(\) => void open\(/)
    expect(src).toContain('requestSwitch(() => void open(')
  })

  it('marks dirty in one place, so the warning cannot disagree with the ref', () => {
    expect(src).toContain('function markDirty')
    expect(src.split('dirty.current = true').length - 1).toBe(1)
    expect(src.split('dirty.current = false').length - 1).toBe(1)
  })
})
