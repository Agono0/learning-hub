import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  settingsSubmitBlock,
  themeControlBlock,
} from '../app/settings/settings-submit-guard'

describe('settingsSubmitBlock', () => {
  it('blocks while the stored row has not landed', () => {
    expect(settingsSubmitBlock({ status: 'pending', hasStored: false, locked: false })).toBe(
      'loading',
    )
  })
  it('says failed, not loading, when the read errored with nothing stored in hand', () => {
    expect(settingsSubmitBlock({ status: 'error', hasStored: false, locked: false })).toBe(
      'failed',
    )
  })
  it('a failed or pending read wins over the focus lock', () => {
    expect(settingsSubmitBlock({ status: 'error', hasStored: false, locked: true })).toBe('failed')
    expect(settingsSubmitBlock({ status: 'pending', hasStored: false, locked: true })).toBe(
      'loading',
    )
  })
  it('allows a write only once the stored row is in hand and the device is not locked', () => {
    expect(settingsSubmitBlock({ status: 'success', hasStored: true, locked: false })).toBeNull()
  })
  it('keeps the focus lock', () => {
    expect(settingsSubmitBlock({ status: 'success', hasStored: true, locked: true })).toBe(
      'locked',
    )
  })
  it('a failed background refetch with the stored row still in hand is not a failed read', () => {
    expect(settingsSubmitBlock({ status: 'error', hasStored: true, locked: false })).toBeNull()
  })
})

describe('themeControlBlock', () => {
  it('holds the theme picker while loading or failed, not for the focus lock or when clear', () => {
    expect(themeControlBlock('loading')).toBe(true)
    expect(themeControlBlock('failed')).toBe(true)
    expect(themeControlBlock('locked')).toBe(false)
    expect(themeControlBlock(null)).toBe(false)
  })
})

describe('settings page wiring (#5676)', () => {
  const src = readFileSync(new URL('../app/settings/page.tsx', import.meta.url), 'utf8')
  it('disables the theme buttons and the save button from the guard', () => {
    expect(src).toContain('disabled={themeControlBlock(submitBlock)}')
    expect(src).toContain('disabled={submitBlock !== null}')
  })
  it('selectTheme and the save mutation refuse without stored settings', () => {
    expect(src).toContain('if (themeControlBlock(submitBlock)) return')
    expect(src).toContain("if (!s) throw new Error(t('settings.read.blocked.loading'))")
  })
})
