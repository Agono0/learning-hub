/**
 * GPU acceleration (Settings → Appearance): the copy exists in both languages, and the
 * applier is mounted on every route, including the shell-free ones.
 *
 * The applier is the only caller of the native command. If it is not mounted on a
 * public form or a sheet on paper, a member who opens one of those first gets the
 * WebView in whatever state the last launch left it. This file checks the mount by
 * reading the source, the same way contrast-level.test.ts checks its marks.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve as pathResolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings.ar'

const here = dirname(fileURLToPath(import.meta.url))

const KEYS = [
  'settings.appearance.gpuAcceleration.label',
  'settings.appearance.gpuAcceleration.description',
  'settings.appearance.gpuAcceleration.failed',
] as const

describe('GPU acceleration copy', () => {
  it.each(KEYS)('%s has text in English', (key) => {
    expect(en[key]?.trim().length ?? 0).toBeGreaterThan(0)
  })

  it.each(KEYS)('%s has text in Arabic', (key) => {
    expect(ar[key]?.trim().length ?? 0).toBeGreaterThan(0)
  })

  it.each(KEYS)('%s is translated, not copied from English', (key) => {
    expect(ar[key]).not.toBe(en[key])
  })
})

describe('GPU applier mount', () => {
  const source = readFileSync(
    pathResolve(join(here, '..', 'src', 'components', 'AppShell.tsx')),
    'utf8',
  )

  it('is mounted in the full shell', () => {
    expect(source).toMatch(/<GpuAccelerationApplier\s*\/>\s*\n\s*<SnoozeRunner/)
  })

  it('is mounted on the shell-free early return (public form and paper)', () => {
    expect(source).toMatch(
      /if \(isPublicForm \|\| isPaper\) \{[\s\S]*?<GpuAccelerationApplier\s*\/>[\s\S]*?\{children\}[\s\S]*?\}/,
    )
  })
})
