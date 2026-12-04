/**
 * The settings profiles panel (SET-1, DPT-005): a profile captures every setting on this device, is
 * stored under one key, comes back after a reload, puts the captured values back in one action, and
 * refuses an empty name, a repeated name and text that is not an exported profile. These assert on what
 * is rendered and stored after the controls are used.
 */
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CATALOGS } from '@learning-hub/core/i18n'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/s6a-settings'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s6a-settings.ar'
import { exportProfile } from '@learning-hub/core/discover/profiles'
import { ProfilesPanel, PROFILES_STORAGE_KEY } from '../../src/components/settings/ProfilesPanel'
import { readStoredSetting, writeStoredSetting } from '../../src/lib/settings-store'

Object.assign(CATALOGS.en, en)
Object.assign(CATALOGS.ar, ar)

const DUCK = 'ambient.ducking'

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

const nameBox = () => screen.getByLabelText('Profile name') as HTMLInputElement
const status = () => document.querySelector('[data-profiles-status]')?.textContent ?? ''
const error = () => document.querySelector('[data-profiles-error]')?.textContent ?? ''
const stored = () =>
  JSON.parse(window.localStorage.getItem(PROFILES_STORAGE_KEY) ?? '[]') as { name: string }[]

function saveAs(name: string) {
  fireEvent.change(nameBox(), { target: { value: name } })
  fireEvent.click(screen.getByRole('button', { name: 'Save current settings as a profile' }))
}

describe('ProfilesPanel', () => {
  it('starts empty and says so', () => {
    render(<ProfilesPanel />)
    expect(screen.getByText('No profiles saved on this device.')).toBeTruthy()
  })

  it('saves the current settings under a name, stores it, and clears the name box', () => {
    render(<ProfilesPanel />)
    saveAs('Study')
    expect(status()).toBe('Profile Study saved.')
    expect(document.querySelector('[data-profile="Study"]')).not.toBeNull()
    expect(stored().map((p) => p.name)).toEqual(['Study'])
    expect(nameBox().value).toBe('')
  })

  it('lists a stored profile again after the panel is mounted afresh', () => {
    const first = render(<ProfilesPanel />)
    saveAs('Exam week')
    first.unmount()
    render(<ProfilesPanel />)
    expect(document.querySelector('[data-profile="Exam week"]')).not.toBeNull()
  })

  it('applies a profile: the captured value comes back and the count is stated', () => {
    expect(readStoredSetting(DUCK)).toBe(true)
    render(<ProfilesPanel />)
    saveAs('Quiet')
    writeStoredSetting(DUCK, false)
    expect(readStoredSetting(DUCK)).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }))
    expect(readStoredSetting(DUCK)).toBe(true)
    expect(status()).toMatch(/Quiet/)
    expect(error()).toBe('')
  })

  it('refuses an empty name and a repeated name, and keeps one copy', () => {
    render(<ProfilesPanel />)
    saveAs('   ')
    expect(error()).toBe('Give the profile a name.')
    expect(stored()).toEqual([])
    saveAs('Same')
    saveAs('Same')
    expect(error()).toBe('A profile with that name already exists.')
    expect(stored()).toHaveLength(1)
  })

  it('refuses text that is not an exported profile, and imports one that is', () => {
    render(<ProfilesPanel />)
    const box = screen.getByLabelText('Import a profile', { selector: 'textarea' })
    fireEvent.change(box, { target: { value: 'not json' } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Import a profile' })[0] as HTMLElement)
    expect(error()).toBe('That is not an exported profile.')

    cleanup()
    render(<ProfilesPanel />)
    saveAs('Carried')
    const json = exportProfile(stored()[0] as never)
    cleanup()
    window.localStorage.clear()
    render(<ProfilesPanel />)
    fireEvent.change(screen.getByLabelText('Import a profile', { selector: 'textarea' }), {
      target: { value: json },
    })
    fireEvent.click(screen.getAllByRole('button', { name: 'Import a profile' })[0] as HTMLElement)
    expect(document.querySelector('[data-profile="Carried"]')).not.toBeNull()
    expect(error()).toBe('')
  })
})
