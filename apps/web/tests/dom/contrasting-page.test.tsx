/**
 * /contrasting, mounted whole with its real translator and the real studio. The page is a thin
 * shell over ContrastingCasesStudio, so what a render would show is the studio's own flow:
 *  - it opens with the telling tab not yet marked done and no lecture on screen;
 *  - "Lock In & Reveal" moves to the telling tab, marks it done and shows the chosen set's lecture;
 *  - choosing another case set clears the reveal (a reveal for one set must not carry over).
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { CANONICAL_CONTRASTING_SETS } from '@learning-hub/core/contrasting'
import ContrastingCasesPage from '../../app/contrasting/page'

afterEach(cleanup)

const button = (text: string | RegExp) =>
  screen
    .getAllByRole('button')
    .find((b) =>
      typeof text === 'string' ? b.textContent?.includes(text) : text.test(b.textContent ?? ''),
    )!

describe('/contrasting', () => {
  it('opens unrevealed, reveals the lecture for the chosen set, and clears it on a new set', () => {
    render(<ContrastingCasesPage />)
    const [first, second] = CANONICAL_CONTRASTING_SETS
    const lecture = first!.canonicalTelling.lectureTitle
    expect(button('3. A Time for Telling').textContent).not.toContain('✓')
    expect(document.body.textContent).not.toContain(lecture)

    fireEvent.click(button('2. Invent Metric / Rule'))
    fireEvent.click(button(/Lock In/))
    expect(button('3. A Time for Telling').textContent).toContain('✓')
    expect(document.body.textContent).toContain(lecture)

    fireEvent.click(button(second!.title.split('&')[0]!.trim()))
    expect(button('3. A Time for Telling').textContent).not.toContain('✓')
    expect(document.body.textContent).not.toContain(lecture)
  })
})
