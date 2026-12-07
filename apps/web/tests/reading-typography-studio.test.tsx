import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { ReadingTypographyStudio } from '@/components/settings/ReadingTypographyStudio'

/**
 * The studio's contract with a screen reader, and the two things a person can only see in the
 * accessibility tree.
 *
 * Every row is a `radiogroup` of `radio` items (Radix's single ToggleGroup), and the chosen segment
 * is marked by a ring — a `layoutId` pill drawn inside the item — not by an attribute a test could
 * read off the DOM by looking at borders. So these tests assert the state where a screen reader
 * reads it: `aria-checked`, with exactly one true in each row. A row that lost its checked item, or
 * kept two, would still look plausible in a screenshot and would be wrong here.
 *
 * The other assertions are the two facts the section exists to keep true: the size stepper writes
 * the same `appearance.font-scale` Appearance writes (never a second setting for one value), and
 * the hint line is drawn for the control a person is on and for no other.
 */

// happy-dom ships a Web Animations stub that never reaches a real finish, and motion's WAAPI driver
// throws from the finish listener it installs on it (39 unhandled errors, exit 1). Dropping the
// stub sends motion down its requestAnimationFrame path, which happy-dom does run. These tests are
// about the accessibility tree; the frames are verified from the browser, not from here.
delete (Element.prototype as unknown as { animate?: unknown }).animate

const ROWS = [
  'study.reading-leading',
  'study.reading-measure',
  'study.reading-align',
  'study.letter-spacing-setting',
  'study.paragraph-spacing-setting',
  'study.hyphenation-preference',
] as const

function row(id: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(`[data-setting="${id}"]`)
  if (!el) throw new Error(`no row for ${id}`)
  return el
}

function stored(id: string): unknown {
  const raw = window.localStorage.getItem(id)
  return raw === null ? null : JSON.parse(raw)
}

afterEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('ReadingTypographyStudio', () => {
  it('draws the sample the reader draws, not a second styling path', () => {
    render(<ReadingTypographyStudio />)
    const sample = screen.getByTestId('reading-sample')
    // `.lh-reading-text` is the class `globals.css` paints from the `--lh-reading-*` properties
    // `AppearanceApplier` writes on <html>; anything else would be a copy that can drift.
    expect(sample.className.split(/\s+/)).toContain('lh-reading-text')
  })

  it('is six radiogroups, each with exactly one checked radio', () => {
    render(<ReadingTypographyStudio />)
    for (const id of ROWS) {
      const group = within(row(id)).getByRole('radiogroup')
      const radios = within(group).getAllByRole('radio')
      expect(radios.length).toBeGreaterThan(1)
      const checked = radios.filter((r) => r.getAttribute('aria-checked') === 'true')
      expect(checked).toHaveLength(1)
      // The ring is drawn for the same item the tree reports as checked.
      expect(checked[0].getAttribute('data-state')).toBe('on')
    }
  })

  it('moves the checked radio and writes the setting when another segment is pressed', async () => {
    render(<ReadingTypographyStudio />)
    const measure = row('study.reading-measure')
    const before = within(measure)
      .getAllByRole('radio')
      .filter((r) => r.getAttribute('aria-checked') === 'true')
    expect(before).toHaveLength(1)

    const narrow = within(measure)
      .getAllByRole('radio')
      .find((r) => r.getAttribute('aria-checked') === 'false')!
    fireEvent.click(narrow)

    await waitFor(() => {
      expect(narrow.getAttribute('aria-checked')).toBe('true')
    })
    expect(within(measure).getAllByRole('radio').filter((r) => r.getAttribute('aria-checked') === 'true')).toHaveLength(1)
    // The stored value is an option the row offers, and the default it replaced is no longer it.
    const written = stored('study.reading-measure')
    expect(typeof written).toBe('string')
    expect(written).not.toBe('normal')
  })

  it('opens on a bounded measure rather than full width', () => {
    render(<ReadingTypographyStudio />)
    const measure = row('study.reading-measure')
    const checked = within(measure)
      .getAllByRole('radio')
      .find((r) => r.getAttribute('aria-checked') === 'true')!
    expect(checked.getAttribute('aria-label')).not.toBe('Full width')
    expect(checked.getAttribute('aria-label')).toBe('Normal')
  })

  it('writes the app’s own text-size setting from the stepper, not a second one', async () => {
    render(<ReadingTypographyStudio />)
    expect(stored('appearance.font-scale')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Larger text' }))
    await waitFor(() => {
      expect(stored('appearance.font-scale')).toBe('large')
    })
    expect(stored('study.reading-font-size')).toBeNull()
  })

  it('draws the hint line for the control under focus and for no other', async () => {
    render(<ReadingTypographyStudio />)
    const hint = screen.getByTestId('reading-typography-hint')
    expect(hint.textContent?.trim()).toBe('')
    expect(document.querySelectorAll('[data-active="true"]')).toHaveLength(0)

    const measure = row('study.reading-measure')
    fireEvent.focus(
      within(measure)
        .getAllByRole('radio')
        .find((r) => r.getAttribute('aria-checked') === 'true')!,
    )
    await waitFor(() => {
      expect(hint.textContent?.trim().length).toBeGreaterThan(0)
    })
    // One sentence, not six, and it belongs to the row a person is on.
    expect(hint.querySelectorAll('p')).toHaveLength(1)
    const active = document.querySelectorAll('[data-active="true"]')
    expect(active).toHaveLength(1)
    expect(active[0].getAttribute('data-setting')).toBe('study.reading-measure')
    // The hint is that row's description, so the row is wired to it.
    expect(within(active[0] as HTMLElement).getByRole('radiogroup').getAttribute('aria-describedby')).toBe(hint.id)
  })
})
