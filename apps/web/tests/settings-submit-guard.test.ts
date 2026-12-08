import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { settingsSubmitBlock, themeControlBlock } from '../app/settings/settings-submit-guard'

describe('settingsSubmitBlock', () => {
  it('blocks while the stored row has not landed', () => {
    expect(settingsSubmitBlock({ status: 'pending', hasStored: false, lock: 'open' })).toBe(
      'loading',
    )
  })
  it('says failed, not loading, when the read errored with nothing stored in hand', () => {
    expect(settingsSubmitBlock({ status: 'error', hasStored: false, lock: 'open' })).toBe('failed')
  })
  it('a failed or pending read wins over the focus lock', () => {
    expect(settingsSubmitBlock({ status: 'error', hasStored: false, lock: 'locked' })).toBe('failed')
    expect(settingsSubmitBlock({ status: 'pending', hasStored: false, lock: 'locked' })).toBe(
      'loading',
    )
  })
  it('allows a write only once the stored row is in hand and the device is not locked', () => {
    expect(settingsSubmitBlock({ status: 'success', hasStored: true, lock: 'open' })).toBeNull()
  })
  it('keeps the focus lock', () => {
    expect(settingsSubmitBlock({ status: 'success', hasStored: true, lock: 'locked' })).toBe(
      'locked',
    )
  })
  it('a failed background refetch with the stored row still in hand is not a failed read', () => {
    expect(settingsSubmitBlock({ status: 'error', hasStored: true, lock: 'open' })).toBeNull()
  })
  it('holds the form when the lock read did not answer', () => {
    // A read that never answered is not the answer "no session is running". Before this branch the
    // form was offered, the save came back 423, and the taxonomy has no 423 branch, so the person
    // was told something unexpected had happened.
    expect(settingsSubmitBlock({ status: 'success', hasStored: true, lock: 'unknown' })).toBe(
      'lock-unknown',
    )
  })
})

describe('themeControlBlock', () => {
  it('holds the theme picker for every reason a save is held, and only those', () => {
    expect(themeControlBlock('loading')).toBe(true)
    expect(themeControlBlock('failed')).toBe(true)
    expect(themeControlBlock('lock-unknown')).toBe(true)
    // The picker writes the same row, so the lock holds it too: left live it applied the theme
    // locally and lost it to the same 423 on the next load.
    expect(themeControlBlock('locked')).toBe(true)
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
  it('reads the lock three ways, so a read that did not answer is not an open form', () => {
    expect(src).toContain("maxLockQuery.status === 'success'")
    expect(src).toContain(": 'unknown'")
    expect(src).toContain('lock: lockState')
  })
  it('says the lock check failed, and offers the read again', () => {
    expect(src).toContain("submitBlock === 'lock-unknown' && maxLockQuery.isError")
    expect(src).toContain('onClick={() => void maxLockQuery.refetch()}')
  })
})
