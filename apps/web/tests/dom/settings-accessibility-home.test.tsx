/**
 * The accessibility home (DPT-001, DPT-004, DPT-005): five groups with their rows and a group reset,
 * the quick access panel with arrow-key movement, and profiles captured and reapplied in one action.
 */
import React from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CATALOGS } from '@learning-hub/core/i18n'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/s6a-settings'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s6a-settings.ar'
import { A11Y_GROUPS } from '@learning-hub/core/discover/home'
import { QUICK_ACCESS_DEFAULT_IDS } from '@learning-hub/core/discover/quick'
import AccessibilitySettingsPage from '../../app/settings/accessibility/page'
import { readStoredSetting, writeStoredSetting } from '../../src/lib/settings-store'

Object.assign(CATALOGS.en, en)
Object.assign(CATALOGS.ar, ar)

const set = (id: string, value: string) => act(() => void writeStoredSetting(id, value))

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

describe('the accessibility home', () => {
  it('shows all five groups, each with rows that explain themselves', () => {
    render(<AccessibilitySettingsPage />)
    for (const group of A11Y_GROUPS) {
      const section = document.getElementById(`a11y-${group}`)!
      expect(section).not.toBeNull()
      expect(section.querySelectorAll('[data-setting-effect]').length).toBeGreaterThan(0)
    }
  })

  it('resets one group and leaves the others alone', () => {
    render(<AccessibilitySettingsPage />)
    set('appearance.reduced-motion', 'reduce')
    set('appearance.editor-width', 'wide')
    const motion = document.getElementById('a11y-motion')!
    // What the shell had already said, from the two writes above. The reset must not add to it.
    const announcedBefore = document.querySelector('[data-settings-announcer]')?.textContent ?? ''
    fireEvent.click(within(motion).getByRole('button', { name: 'Reset Motion' }))
    expect(readStoredSetting('appearance.reduced-motion')).toBe('system')
    expect(readStoredSetting('appearance.editor-width')).toBe('wide')
    expect(document.querySelector('[data-a11y-home-status]')?.textContent).toBe(
      '1 setting in Motion reset',
    )
    // One live region says it, and it is this page's. The shell hears the same writes through the
    // store; on main it announced the burst's last row in its own words as well, so a reader heard
    // the reset twice, and the second sentence was about a row they had not chosen.
    expect(document.querySelector('[data-settings-announcer]')?.textContent ?? '').toBe(
      announcedBefore,
    )
  })

  it('says the same sentence again when the same reset happens twice', () => {
    render(<AccessibilitySettingsPage />)
    const motion = document.getElementById('a11y-motion')!
    const resetMotion = within(motion).getByRole('button', { name: 'Reset Motion' })
    set('appearance.reduced-motion', 'reduce')
    fireEvent.click(resetMotion)
    const first = document.querySelector('[data-a11y-home-status]')!
    expect(first.textContent).toBe('1 setting in Motion reset')
    const firstSentence = first.querySelector('span')
    set('appearance.reduced-motion', 'reduce')
    fireEvent.click(resetMotion)
    const second = document.querySelector('[data-a11y-home-status]')!
    // The same sentence in a new node inside a region that is already mounted: on main the region
    // was rewritten with identical text, so the DOM did not change and a reader who reset the same
    // group twice heard the second not at all.
    expect(second).toBe(first)
    expect(second.querySelector('span')).not.toBe(firstSentence)
    expect(second.textContent).toBe('1 setting in Motion reset')
  })
})

describe('quick access', () => {
  it('lists the five controls and moves between them with the arrow keys', () => {
    render(<AccessibilitySettingsPage />)
    const rows = document.querySelectorAll('[data-quick-row]')
    expect([...rows].map((r) => r.getAttribute('data-quick-row'))).toEqual([
      ...QUICK_ACCESS_DEFAULT_IDS,
    ])
    const controls = [
      ...document.querySelectorAll<HTMLElement>(
        '[data-quick-row] select, [data-quick-row] button[role="switch"]',
      ),
    ]
    controls[0]!.focus()
    fireEvent.keyDown(controls[0]!, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(controls[1])
    fireEvent.keyDown(controls[1]!, { key: 'ArrowUp' })
    fireEvent.keyDown(controls[0]!, { key: 'ArrowUp' })
    expect(document.activeElement).toBe(controls[controls.length - 1])
  })
})

describe('profiles', () => {
  it('captures the current values, reapplies them in one action, and refuses a repeat name', () => {
    render(<AccessibilitySettingsPage />)
    set('appearance.font-scale', 'large')
    fireEvent.change(screen.getByLabelText('Profile name'), { target: { value: 'Evening' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save current settings as a profile' }))
    expect(document.querySelector('[data-profile="Evening"]')).not.toBeNull()
    set('appearance.font-scale', 'small')
    set('appearance.reduced-motion', 'reduce')
    fireEvent.click(
      within(document.querySelector('[data-profile="Evening"]') as HTMLElement).getByRole(
        'button',
        { name: 'Apply' },
      ),
    )
    expect(readStoredSetting('appearance.font-scale')).toBe('large')
    expect(readStoredSetting('appearance.reduced-motion')).toBe('system')
    expect(document.querySelector('[data-profiles-status]')?.textContent).toBe(
      'Evening applied, 2 settings changed',
    )
    fireEvent.change(screen.getByLabelText('Profile name'), { target: { value: 'Evening' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save current settings as a profile' }))
    expect(document.querySelector('[data-profiles-error]')?.textContent).toBe(
      'A profile with that name already exists.',
    )
  })

  it('imports an exported profile and refuses one from another version', () => {
    render(<AccessibilitySettingsPage />)
    const box = screen.getByPlaceholderText('Paste an exported profile here')
    fireEvent.change(box, {
      target: {
        value: JSON.stringify({ schemaVersion: 9, name: 'Old', deviceId: 'd', values: {} }),
      },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Import a profile' }))
    expect(document.querySelector('[data-profiles-error]')?.textContent).toBe(
      'That profile comes from another version and was not applied.',
    )
    fireEvent.change(box, {
      target: {
        value: JSON.stringify({
          schemaVersion: 1,
          name: 'Big text',
          deviceId: 'd',
          values: { 'appearance.font-scale': 'xlarge' },
        }),
      },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Import a profile' }))
    fireEvent.click(
      within(document.querySelector('[data-profile="Big text"]') as HTMLElement).getByRole(
        'button',
        { name: 'Apply' },
      ),
    )
    expect(readStoredSetting('appearance.font-scale')).toBe('xlarge')
  })
})
