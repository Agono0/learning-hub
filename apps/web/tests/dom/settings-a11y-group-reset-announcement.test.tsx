/**
 * A group reset on /settings/accessibility writes every setting in its group at once. What it used to
 * say about that was one `sr-only` paragraph at the bottom of the page, while the settings shell
 * announced each write separately - so a sighted reader saw twenty controls move with no account of
 * it, and a screen reader heard twenty sentences and no summary.
 *
 * The press now shows its plan before it writes: the rows it would move, then a button that writes
 * them. A group already at its defaults says so and writes nothing at all. After the write the count
 * is stated once, in the group it changed. These tests hold both halves: the plan names what will
 * move and nothing has moved until it is confirmed, the line after the write is visible and where the
 * press happened, the shell stays silent for the burst, and a second reset of the same group is a new
 * sentence inside a region that was already mounted, so it is announced again. The last block checks
 * the copy in Arabic.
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
import { readStoredSetting, writeStoredSetting } from '../../src/lib/settings-store'

Object.assign(CATALOGS.en, en)
Object.assign(CATALOGS.ar, ar)

/** The words these assertions and attributes carry, as the catalogs spell them. */
const STATUS_ROLE = adminEn['admin.residency.status']
const GROUP_INPUT = templateAr['template.add.input']
const NOTHING_AR = hudAr['s57.knowledgespacehud.26']

const set = (id: string, value: string | boolean) => act(() => void writeStoredSetting(id, value))

/** Both of these are booleans defaulting to true, so a reset of `input` changes exactly the two. */
const inputGroup = () => document.getElementById('a11y-input') as HTMLElement
const pressReset = () =>
  fireEvent.click(within(inputGroup()).getByRole('button', { name: 'Reset Input' }))
const resetPlan = () => inputGroup().querySelector('[data-a11y-reset-plan]') as HTMLElement | null
const statusLine = () => document.querySelector('[data-a11y-home-status]') as HTMLElement | null
/** The two steps a reader takes: press to see the plan, then confirm the button inside it. */
const resetInput = () => {
  pressReset()
  fireEvent.click(within(resetPlan()!).getAllByRole('button')[0]!)
}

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
  it('lists what it will change before it writes anything', () => {
    render(<AccessibilitySettingsPage />)
    set('shortcuts.enabled', false)
    set('shortcuts.keep-chords', false)

    pressReset()

    const plan = resetPlan()
    expect(plan).not.toBeNull()
    expect(plan!.closest('section')?.id).toBe('a11y-input')
    expect(plan!.textContent).toContain('Reset will change 2 settings')
    // One row per setting that would move, under the label the row itself already carries.
    expect(within(plan!).getAllByRole('listitem').length).toBe(2)
    // The press alone writes nothing: no sentence, and the setting is still off.
    expect(statusLine()).toBeNull()
    expect(readStoredSetting('shortcuts.enabled')).toBe(false)
  })

  it('writes the plan only when the plan is confirmed', () => {
    render(<AccessibilitySettingsPage />)
    set('shortcuts.enabled', false)
    set('shortcuts.keep-chords', false)

    resetInput()

    expect(readStoredSetting('shortcuts.enabled')).toBe(true)
    expect(readStoredSetting('shortcuts.keep-chords')).toBe(true)
    // The plan is gone once it has been carried out.
    expect(resetPlan()).toBeNull()
    expect(statusLine()!.textContent).toBe('2 settings in Input reset')
  })

  it('says a group is already at its defaults instead of writing it', () => {
    render(<AccessibilitySettingsPage />)
    set('shortcuts.enabled', false)
    resetInput()

    pressReset()

    expect(resetPlan()).toBeNull()
    expect(statusLine()!.textContent).toBe(
      'Nothing to reset in Input: every setting there is already at its default.',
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

describe('the reset copy in Arabic', () => {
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

  it('picks the Arabic plural category for the plan and its confirm button', () => {
    for (const key of ['s6a.home.groupResetPlanTitle', 's6a.home.groupResetConfirm'] as const) {
      const message = ar[key]!
      const two = formatMessage(message, { count: 2 }, 'ar')
      const many = formatMessage(message, { count: 20 }, 'ar')
      // Two settings is the dual in Arabic and twenty is not: a plan that only had `other` would
      // read both the same way.
      expect(two).toMatch(/إعداد(ان|ين)/)
      expect(two).not.toContain('{')
      expect(many).not.toContain('{')
      expect(many).not.toBe(two)
    }
  })

  it('names the group when there is nothing to reset', () => {
    expect(formatMessage(ar['s6a.home.groupResetNothing']!, { group: GROUP_INPUT }, 'ar')).toContain(
      GROUP_INPUT,
    )
  })
})
