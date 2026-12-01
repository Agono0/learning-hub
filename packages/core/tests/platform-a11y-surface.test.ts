/**
 * PLAT-1036 — the accessibility surface contract. The barrel and the component files are read
 * from the shipped sources, so a renamed or dropped export fails here.
 */
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  PINNED_COMPONENT_EXPORTS,
  PINNED_UI_EXPORTS,
  barrelExports,
  duplicatePins,
  missingExports,
} from '../src/platform-a11y-surface'

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8')
const barrel = read('apps/web/src/ui/index.ts')

describe('the barrel exposes the pinned UI components (rule 2)', () => {
  it('IconButton and Sheet are exported', () => {
    expect(missingExports(barrel, PINNED_UI_EXPORTS)).toEqual([])
  })

  it('a name that is not there is reported', () => {
    expect(missingExports(barrel, ['NoSuchComponent'])).toEqual(['NoSuchComponent'])
  })
})

describe('the pinned component modules exist (rule 1)', () => {
  it.each(PINNED_COMPONENT_EXPORTS)('%s resolves to a module that exports it', (name) => {
    const path = `apps/web/src/components/${name}.tsx`
    expect(existsSync(new URL(`../../../${path}`, import.meta.url))).toBe(true)
    expect(barrelExports(read(path), name)).toBe(true)
  })
})

describe('a broken export fails the contract (acceptance 3)', () => {
  it('detects a dropped export line', () => {
    const broken = barrel.replace(/export \{ IconButton[^\n]*\n/, '')
    expect(barrelExports(broken, 'IconButton')).toBe(false)
    expect(missingExports(broken, ['IconButton'])).toEqual(['IconButton'])
  })

  it('accepts both export forms', () => {
    expect(barrelExports("export { Sheet } from './Sheet'", 'Sheet')).toBe(true)
    expect(barrelExports('export function Sheet() {}', 'Sheet')).toBe(true)
    expect(barrelExports("export { type SheetProps } from './Sheet'", 'Sheet')).toBe(false)
  })
})

describe('no name is pinned twice (rule 3)', () => {
  it('reports duplicates', () => {
    expect(duplicatePins(['IconButton', 'Sheet'])).toEqual([])
    expect(duplicatePins(['IconButton', 'IconButton'])).toEqual(['IconButton'])
  })
})
