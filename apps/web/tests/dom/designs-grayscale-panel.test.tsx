/**
 * The grayscale panel (MKT-401).
 *
 * The panel exists so a person can turn colour off and read what is left. Off, it must ask the
 * question and say nothing else. On, it names each pair that collides, says the check is advice
 * rather than a block, and stays quiet about pairs that are fine.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import {
  GrayscalePanel,
  type GrayscaleFacts,
} from '../../src/components/marketplace/GrayscalePanel'

afterEach(cleanup)

const en = createTranslator('en').t
const ar = createTranslator('ar').t

const colliding: GrayscaleFacts = {
  light: {
    advisories: [
      {
        pair: ['--status-success-text', '--status-warning-text'],
        distance: 0.012,
        blocking: false,
        key: 'design.grayscale.closeStatus',
      },
    ],
  },
  dark: { advisories: [] },
  mark: { present: true, fails: true, options: ['underline', 'weight'] },
  toggle: { available: true, inPreflight: true, blocking: false },
}

describe('GrayscalePanel', () => {
  it('asks the question and shows nothing else while the toggle is off', () => {
    render(<GrayscalePanel t={en} facts={colliding} on={false} onToggle={() => {}} />)
    expect(screen.getByText('Check this design without colour')).toBeTruthy()
    expect(screen.queryByText(/look alike without colour/)).toBeNull()
    expect(screen.queryByText('This is advice. Nothing is blocked by it.')).toBeNull()
  })

  it('names the colliding pair once the toggle is on, and says it is advice', () => {
    render(<GrayscalePanel t={en} facts={colliding} on onToggle={() => {}} />)
    expect(
      screen.getByText(
        '--status-success-text and --status-warning-text look alike without colour (0.012).',
      ),
    ).toBeTruthy()
    expect(screen.getByText('This is advice. Nothing is blocked by it.')).toBeTruthy()
    expect(screen.getByText('No two status colours collide once colour is removed.')).toBeTruthy()
  })

  it('offers the non colour emphasis when the mark cannot rely on hue', () => {
    render(<GrayscalePanel t={en} facts={colliding} on onToggle={() => {}} />)
    expect(
      screen.getByText(
        'The highlight is close to the text, so a mark also gets underline, weight.',
      ),
    ).toBeTruthy()
  })

  it('hands the new toggle state back to the editor', () => {
    const onToggle = vi.fn()
    render(<GrayscalePanel t={en} facts={colliding} on={false} onToggle={onToggle} />)
    screen.getByRole('checkbox').click()
    expect(onToggle).toHaveBeenCalledWith(true)
  })

  it('speaks Arabic in the same places', () => {
    render(<GrayscalePanel t={ar} facts={colliding} on onToggle={() => {}} />)
    expect(screen.getByText('المعنى بلا لون')).toBeTruthy()
    expect(screen.getByText('هذه نصيحة، ولا شيء يُمنع بسببها.')).toBeTruthy()
  })

  it('says the check failed instead of staying silent about a check nobody answered', () => {
    render(
      <GrayscalePanel t={en} facts={null} on error={new Error('offline')} onToggle={() => {}} />,
    )
    const failure = screen.getByTestId('localized-load-failure')
    expect(failure.textContent).toMatch(/couldn't load the colour check/i)
    // The panel's own translator, so the sentence is read from the catalog rather than typed here.
    expect(screen.queryByText(en('design.grayscale.none'))).toBeNull()
  })
})
