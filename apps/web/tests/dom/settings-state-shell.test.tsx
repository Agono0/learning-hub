/**
 * The settings shell's state rules at the surface (SET-2): what a screen reader hears, undo, the
 * restore with its count and its undo, a risky change that counts down and reverts, a child row that
 * is off because its parent is off, and the two-device case where the later write wins and the
 * losing device is told. These assert on what is rendered and stored after the controls are used.
 */
import React from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CATALOGS } from '@learning-hub/core/i18n'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/s6a-settings'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s6a-settings.ar'
import { RegistryRow } from '../../src/components/settings/RegistryRow'
import { SettingsStateShell } from '../../src/components/settings/SettingsStateShell'
import { readStoredSetting, writeStoredSetting } from '../../src/lib/settings-store'
import { receiveRemoteWrites } from '../../src/lib/settings-remote'

Object.assign(CATALOGS.en, en)
Object.assign(CATALOGS.ar, ar)

const DUCK = 'ambient.ducking'

beforeEach(() => {
  window.localStorage.clear()
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const mount = (ids: string[] = [DUCK]) =>
  render(
    <>
      <SettingsStateShell />
      {ids.map((id) => (
        <RegistryRow key={id} id={id} />
      ))}
    </>,
  )

const announcer = () => document.querySelector('[data-settings-announcer]')?.textContent ?? ''
const duckSwitch = () => screen.getAllByRole('switch')[0] as HTMLElement
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms))

describe('announce and summary', () => {
  it('says what changed and what it is now, and offers undo', () => {
    mount()
    expect(readStoredSetting(DUCK)).toBe(true)
    fireEvent.click(duckSwitch())
    expect(readStoredSetting(DUCK)).toBe(false)
    expect(announcer()).toBe('Lower sounds while the app speaks: Off')
    expect(document.querySelector('[data-settings-summary]')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(readStoredSetting(DUCK)).toBe(true)
    expect(document.querySelector('[data-settings-summary]')).toBeNull()
  })

  it('says nothing when the same value is written again', () => {
    mount()
    act(() => void writeStoredSetting(DUCK, true))
    expect(announcer()).toBe('')
    expect(document.querySelector('[data-settings-summary]')).toBeNull()
  })

  it('takes the undo away once the window has passed', () => {
    mount()
    fireEvent.click(duckSwitch())
    tick(9000)
    expect(document.querySelector('[data-settings-summary]')).toBeNull()
    expect(readStoredSetting(DUCK)).toBe(false)
  })
})

describe('every row explains itself', () => {
  it('renders the effect line, the starting value and the state in words', () => {
    mount()
    const meta = document.querySelector(`[data-setting-meta="${DUCK}"]`)!
    expect(meta.querySelector('[data-setting-effect]')?.textContent).toBeTruthy()
    expect(meta.querySelector('[data-setting-default]')?.textContent).toContain(
      'Still at its starting value.',
    )
    expect(meta.querySelector('[data-setting-state]')?.textContent).toBe(
      'Lower sounds while the app speaks: On',
    )
    fireEvent.click(duckSwitch())
    expect(meta.querySelector('[data-setting-default]')?.textContent).toContain('Started at: On')
  })

  it('says whether a row follows the system or overrides it', () => {
    mount(['appearance.reduced-motion'])
    const follow = () => document.querySelector('[data-setting-follow]')
    expect(follow()?.getAttribute('data-setting-follow')).toBe('system')
    expect(follow()?.textContent).toBe('Following the system')
    fireEvent.change(document.getElementById('appearance.reduced-motion')!, {
      target: { value: 'reduce' },
    })
    expect(follow()?.getAttribute('data-setting-follow')).toBe('override')
    expect(follow()?.textContent).toBe('Set here, not following the system')
    expect(document.querySelector('[data-preview="motion"]')).not.toBeNull()
  })
})

describe('a child row stays visible when its parent is off', () => {
  it('disables the child, says why, and enables it when the parent turns on', () => {
    mount(['notice.quiet-enabled', 'notice.quiet-start'])
    const child = document.getElementById('notice.quiet-start') as HTMLInputElement
    expect(child.closest('fieldset')?.disabled).toBe(true)
    expect(
      document.querySelector('[data-setting-depend="notice.quiet-enabled"]')?.textContent,
    ).toContain('Off because Quiet hours is off')
    fireEvent.click(screen.getAllByRole('switch')[0]!)
    expect(child.closest('fieldset')?.disabled).toBe(false)
    expect(document.querySelector('[data-setting-depend]')).toBeNull()
  })
})

describe('restore every default', () => {
  it('counts what will change, asks first, restores, and undoes', () => {
    mount([DUCK, 'sync.backup-reminder'])
    fireEvent.click(screen.getAllByRole('switch')[0]!)
    fireEvent.click(screen.getAllByRole('switch')[1]!)
    fireEvent.click(document.querySelector('[data-settings-restore-open]')!)
    expect(screen.getByText('Restore 2 settings to their defaults?')).toBeTruthy()
    expect(readStoredSetting(DUCK)).toBe(false)
    expect(document.querySelectorAll('[data-restore-row]').length).toBe(2)
    fireEvent.click(screen.getByRole('button', { name: 'Restore now' }))
    expect(readStoredSetting(DUCK)).toBe(true)
    expect(readStoredSetting('sync.backup-reminder')).toBe(true)
    expect(announcer()).toBe('2 settings restored')
    fireEvent.click(screen.getByRole('button', { name: 'Undo the restore' }))
    expect(readStoredSetting(DUCK)).toBe(false)
    expect(readStoredSetting('sync.backup-reminder')).toBe(false)
  })

  it('says nothing to restore and offers no restore button when all is default', () => {
    mount()
    fireEvent.click(document.querySelector('[data-settings-restore-open]')!)
    expect(screen.getByText('Every setting is already at its default.')).toBeTruthy()
    expect(
      (screen.getByRole('button', { name: 'Restore now' }) as HTMLButtonElement).disabled,
    ).toBe(true)
  })
})

describe('a risky change counts down and goes back', () => {
  const DIR = 'language.direction-override'
  const pick = (value: string) =>
    fireEvent.change(document.getElementById(DIR)!, { target: { value } })

  it('reverts by itself when nobody confirms', () => {
    mount([DIR])
    pick('rtl')
    expect(readStoredSetting(DIR)).toBe('rtl')
    expect(document.querySelector('[data-revert-countdown]')?.textContent).toBe(
      'Undoing in 15 seconds',
    )
    tick(5000)
    expect(document.querySelector('[data-revert-countdown]')?.textContent).toBe(
      'Undoing in 10 seconds',
    )
    tick(11000)
    expect(readStoredSetting(DIR)).toBe('auto')
    expect(document.querySelector('[data-settings-revert]')).toBeNull()
    expect(announcer()).toContain('went back to its earlier value')
  })

  it('keeps the change once confirmed', () => {
    mount([DIR])
    pick('rtl')
    fireEvent.click(screen.getByRole('button', { name: 'Keep the change' }))
    tick(20000)
    expect(readStoredSetting(DIR)).toBe('rtl')
  })

  it('gives more time at most twice', () => {
    mount([DIR])
    pick('ltr')
    for (let i = 0; i < 2; i += 1)
      fireEvent.click(screen.getByRole('button', { name: 'Give me more time' }))
    expect(
      (screen.getByRole('button', { name: 'Give me more time' }) as HTMLButtonElement).disabled,
    ).toBe(true)
    expect(document.querySelector('[data-revert-countdown]')?.textContent).toBe(
      'Undoing in 25 seconds',
    )
  })
})

describe('two devices, one setting', () => {
  const remote = (value: boolean, at: number, device = 'phone') => ({
    device,
    key: DUCK,
    value: JSON.stringify(value),
    at,
  })

  it('takes the later remote write and tells this device its change lost', () => {
    mount()
    fireEvent.click(duckSwitch()) // this device turns it off
    act(() => receiveRemoteWrites([remote(true, Date.now() + 5000)]))
    expect(readStoredSetting(DUCK)).toBe(true)
    const lost = document.querySelector('[data-settings-lost]')!
    expect(lost.textContent).toContain(
      'Your change to Lower sounds while the app speaks was replaced by a later change on phone. It is now On.',
    )
    expect(announcer()).toContain('replaced by a later change')
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(document.querySelector('[data-settings-lost]')).toBeNull()
  })

  it('keeps the local value when the local write is the later one, and tells no one', () => {
    mount()
    fireEvent.click(duckSwitch())
    act(() => receiveRemoteWrites([remote(true, Date.now() - 5000)]))
    expect(readStoredSetting(DUCK)).toBe(false)
    expect(document.querySelector('[data-settings-lost]')).toBeNull()
  })

  it('applies a remote write quietly when this device had not changed the row', () => {
    mount()
    act(() => receiveRemoteWrites([remote(false, Date.now())]))
    expect(readStoredSetting(DUCK)).toBe(false)
    expect(document.querySelector('[data-settings-lost]')).toBeNull()
  })

  it('treats a write from another window on this profile as a remote write', () => {
    mount()
    fireEvent.click(duckSwitch())
    vi.setSystemTime(Date.now() + 3000)
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: DUCK, newValue: 'true' }))
    })
    expect(readStoredSetting(DUCK)).toBe(true)
    expect(document.querySelector('[data-settings-lost]')?.textContent).toContain('another device')
  })

  it('never lets a device-scope row travel between devices', () => {
    mount(['notice.quiet-enabled'])
    act(() =>
      receiveRemoteWrites([
        { device: 'phone', key: 'notice.quiet-enabled', value: 'true', at: Date.now() + 1 },
      ]),
    )
    expect(readStoredSetting('notice.quiet-enabled')).toBe(false)
  })
})
