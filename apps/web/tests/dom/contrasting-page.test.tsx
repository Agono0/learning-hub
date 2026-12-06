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
import { en as enStudios } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'
import ContrastingCasesPage from '../../app/contrasting/page'

afterEach(cleanup)

const TELLING_TAB = enStudios['s4q.cc.tab3']!
const INVENT_TAB = enStudios['s4m.contrastingcases.07']!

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
    expect(button(TELLING_TAB).textContent).not.toContain('✓')
    expect(document.body.textContent).not.toContain(lecture)

    fireEvent.click(button(INVENT_TAB))
    fireEvent.click(button(/Lock In/))
    expect(button(TELLING_TAB).textContent).toContain('✓')
    expect(document.body.textContent).toContain(lecture)

    fireEvent.click(button(second!.title.split('&')[0]!.trim()))
    expect(button(TELLING_TAB).textContent).not.toContain('✓')
    expect(document.body.textContent).not.toContain(lecture)
  })
})
