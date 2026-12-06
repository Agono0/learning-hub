/**
 * A group reset on /settings/accessibility writes every setting in its group at once. What it used to
 * say about that was one `sr-only` paragraph at the bottom of the page, while the settings shell
 * announced each write separately - so a sighted reader saw twenty controls move with no account of
 * it, and a screen reader heard twenty sentences and no summary.
 *
 * The reset now writes quietly and says the count itself, in the group it changed, once. These tests
 * hold the three parts of that: the line is visible and where the press happened, the shell stays
 * silent for the burst, and a second reset of the same group is a new sentence inside a region that
 * was already mounted, so it is announced again. The last block checks the sentence in Arabic,
 * because it is the only voice this press has.
 */
import React from 'react'
import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CATALOGS, formatMessage } from '@learning-hub/core/i18n'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/s6a-settings'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/s6a-settings.ar'
import { en as adminEn } from '@learning-hub/core/i18n/catalogs/lanes/l15b-admin-console'
import { ar as templateAr } from '@learning-hub/core/i18n/catalogs/lanes/l11-template-builder.ar'
import { ar as hudAr } from '@learning-hub/core/i18n/catalogs/lanes/s57-hud-keys.ar'
import AccessibilitySettingsPage from '../../app/settings/accessibility/page'
import { writeStoredSetting } from '../../src/lib/settings-store'

Object.assign(CATALOGS.en, en)
Object.assign(CATALOGS.ar, ar)

/** The words these assertions and attributes carry, as the catalogs spell them. */
const STATUS_ROLE = adminEn['admin.residency.status']
const GROUP_INPUT = templateAr['template.add.input']
const NOTHING_AR = hudAr['s57.knowledgespacehud.26']

const set = (id: string, value: string | boolean) => act(() => void writeStoredSetting(id, value))

/** Both of these are booleans defaulting to true, so a reset of `input` changes exactly the two. */
const inputGroup = () => document.getElementById('a11y-input') as HTMLElement
const resetInput = () =>
  fireEvent.click(within(inputGroup()).getByRole('button', { name: 'Reset Input' }))
const statusLine = () => document.querySelector('[data-a11y-home-status]') as HTMLElement | null

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

describe('a group reset says what it did', () => {
  it('mounts its region before anything is reset, so the sentence is a change and not initial content', () => {
    render(<AccessibilitySettingsPage />)
    // Nothing has been reset, so no region carries a sentence yet...
    expect(statusLine()).toBeNull()
    // ...but every group already has its region in the document. A region inserted together with
    // its text is dropped by readers that treat the text as initial content, which is the failure
    // this shape exists to avoid.
    expect(document.querySelectorAll('section[id^="a11y-"] > p[role="status"]').length).toBe(
      document.querySelectorAll('section[id^="a11y-"]').length,
    )
  })
  it('shows the count inside the group it reset, not in a screen-reader-only line', () => {
    render(<AccessibilitySettingsPage />)
    set('shortcuts.enabled', false)
    set('shortcuts.keep-chords', false)

    resetInput()

    const line = statusLine()
    expect(line).not.toBeNull()
    expect(line!.closest('section')?.id).toBe('a11y-input')
    expect(line!.className).not.toContain('sr-only')
    expect(line!.getAttribute('role')).toBe(STATUS_ROLE)
    expect(line!.textContent).toBe('2 settings in Input reset')
  })

  it('leaves the shell silent, so the burst is one sentence rather than one per row', () => {
    render(<AccessibilitySettingsPage />)
    set('shortcuts.enabled', false)
    set('shortcuts.keep-chords', false)
    const announcer = document.querySelector('[data-settings-announcer]') as HTMLElement
    expect(announcer).not.toBeNull()

    resetInput()

    // The shell announces a single change; a batch the caller states itself must not also be read
    // out one row at a time.
    expect(announcer.textContent?.trim()).toBe('')
  })

  it('puts a new sentence inside the mounted region on a second reset, so it is announced again', () => {
    render(<AccessibilitySettingsPage />)
    set('shortcuts.enabled', false)
    resetInput()
    const first = statusLine()
    expect(first!.textContent).toBe('1 setting in Input reset')
    const firstSentence = first!.querySelector('span')
    expect(firstSentence).not.toBeNull()

    set('shortcuts.enabled', false)
    resetInput()
    const second = statusLine()
    expect(second!.textContent).toBe('1 setting in Input reset')
    // The region is the same node: it has to be in the document before the sentence or VoiceOver
    // drops the message as initial content. The sentence inside it is a new node, so the DOM did
    // change and the reader hears the second reset.
    expect(second).toBe(first)
    expect(second!.querySelector('span')).not.toBe(firstSentence)
  })
})

describe('the reset sentence in Arabic', () => {
  const template = ar['s6a.home.groupResetDone']!

  it('picks the Arabic plural category for the count and fills both arguments', () => {
    const two = formatMessage(template, { count: 2, group: GROUP_INPUT }, 'ar')
    const many = formatMessage(template, { count: 20, group: GROUP_INPUT }, 'ar')
    expect(two).toContain('إعدادان')
    expect(two).toContain(GROUP_INPUT)
    expect(many).toContain(GROUP_INPUT)
    expect(many).not.toBe(two)
    expect(two).not.toContain('{')
    expect(many).not.toContain('{')
  })

  it('says there was nothing to reset at zero', () => {
    expect(formatMessage(template, { count: 0, group: GROUP_INPUT }, 'ar')).toContain(NOTHING_AR)
  })
})
