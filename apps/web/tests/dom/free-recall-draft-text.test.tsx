/**
 * `/free-recall` mid-recall across a reload (#2347-adjacent, free-recall page audit).
 *
 * The draft kept the passage and the round chain but not the recall text, so a reload in the middle
 * of the recall phase - the one part of the page a person cannot re-derive - threw the writing away
 * while the passage and the scores survived. The text is part of the draft now, and a non-empty text
 * puts the reader back in the recall phase instead of on the passage box.
 *
 * Claims: the recall text comes back after a remount, in the recall phase; a draft written before
 * the text was stored (payload v1, no `text`) is still read rather than dropped.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return { ...actual, apiSend: vi.fn(async () => ({ report: {}, gaps: [], eiFacts: [] })) }
})

import FreeRecallPage from '../../app/free-recall/page'
import { FREE_RECALL_DRAFT_KEY, passageFingerprint } from '../../src/lib/free-recall-draft'

const PASSAGE =
  'The mitochondrion is the organelle that produces most of the cell ATP through oxidative ' +
  'phosphorylation. Electrons travel along the inner membrane chain and pump protons into the ' +
  'intermembrane space, and the resulting gradient drives ATP synthase.'

const RECALL = 'Mitochondria make ATP. Electrons move along the inner membrane and pump protons.'

function button(text: string): HTMLElement {
  const hit = Array.from(document.querySelectorAll('button')).find(
    (b) => (b.textContent ?? '').trim() === text,
  )
  if (!hit) throw new Error(`no button named ${text}`)
  return hit
}

function recallBox(): HTMLTextAreaElement | null {
  return document.querySelector('textarea[id="fr-recall"]')
}

describe('/free-recall keeps the writing across a reload', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })
  afterEach(cleanup)

  it('restores the recall text and the recall phase after a remount', async () => {
    const first = render(React.createElement(FreeRecallPage))
    act(() => {
      fireEvent.change(document.querySelector('textarea[id="fr-passage"]')!, {
        target: { value: PASSAGE },
      })
    })
    fireEvent.click(button('Start studying'))
    fireEvent.click(button('Hide it and recall'))

    const box = recallBox()
    expect(box).not.toBeNull()
    act(() => {
      fireEvent.change(box!, { target: { value: RECALL } })
    })

    await waitFor(() => {
      const raw = window.localStorage.getItem(FREE_RECALL_DRAFT_KEY)
      expect(raw).not.toBeNull()
      expect(JSON.parse(raw as string).text).toBe(RECALL)
    })

    first.unmount()

    render(React.createElement(FreeRecallPage))
    await waitFor(() => expect(recallBox()?.value).toBe(RECALL))
    // And the phase is the recall phase, not the passage box that would clear it on the next click.
    expect(document.querySelector('textarea[id="fr-passage"]')).toBeNull()
  })

  it('reads a draft written before the text was stored', async () => {
    window.localStorage.setItem(
      FREE_RECALL_DRAFT_KEY,
      JSON.stringify({
        v: 1,
        passage: PASSAGE,
        history: [55],
        fingerprint: passageFingerprint(PASSAGE),
      }),
    )

    render(React.createElement(FreeRecallPage))
    const passageBox = document.querySelector('textarea[id="fr-passage"]') as HTMLTextAreaElement
    expect(passageBox.value).toBe(PASSAGE)
    // No text in that shape, so the reader lands on the passage box rather than an empty recall box.
    expect(recallBox()).toBeNull()
  })
})
