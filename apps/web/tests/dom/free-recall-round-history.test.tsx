/**
 * `/free-recall` across a reload (#2336).
 *
 * The route behind the page is stateless, so the page has to keep the passage and the round chain
 * itself: score two rounds, unmount, mount again, and the passage is still in the box and the next
 * score is round 3 rather than round 1.
 *
 * Claims: the passage comes back after a remount; the round chain continues instead of restarting;
 * a different passage starts its chain over.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react'

const apiSend = vi.fn(async (_path: string, _method: string, body?: unknown) => {
  const history = Array.isArray((body as { history?: unknown })?.history)
    ? ((body as { history: number[] }).history as number[])
    : []
  return {
    report: {
      recallScore: 40 + history.length * 5,
      band: 'developing',
      recalled: 1,
      partial: 0,
      missed: 0,
      units: [],
      intrusions: [],
      feedback: ['stub feedback'],
    },
    gaps: [],
    eiFacts: [],
    next: { action: 'retry', reason: 'stub reason' },
    delayMinutes: 5,
    round: history.length + 1,
  }
})

vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiSend: (...args: unknown[]) => apiSend(...(args as [string, string, unknown])),
  }
})

import FreeRecallPage from '../../app/free-recall/page'

const PASSAGE =
  'The mitochondrion is the organelle that produces most of the cell ATP through oxidative ' +
  'phosphorylation. Electrons travel along the inner membrane chain and pump protons into the ' +
  'intermembrane space, and the resulting gradient drives ATP synthase. Muscle cells carry many ' +
  'mitochondria because contraction is expensive, and red blood cells carry none.'

function button(text: string): HTMLElement {
  const hit = Array.from(document.querySelectorAll('button')).find(
    (b) => (b.textContent ?? '').trim() === text,
  )
  if (!hit) throw new Error(`no button named ${text}`)
  return hit
}

function hasButton(text: string): boolean {
  return Array.from(document.querySelectorAll('button')).some(
    (b) => (b.textContent ?? '').trim() === text,
  )
}

function roundShown(): number | null {
  const m = /Round (\d+):/.exec(document.body.textContent ?? '')
  return m ? Number(m[1]) : null
}

async function scoreOneRound(recall: string): Promise<number | null> {
  if (hasButton('Start studying')) fireEvent.click(button('Start studying'))
  fireEvent.click(button('Hide it and recall'))
  const recallBox = Array.from(document.querySelectorAll('textarea')).find((t) => {
    const id = t.getAttribute('id')
    const label = id ? (document.querySelector(`label[for="${id}"]`)?.textContent ?? '') : ''
    return /remember/i.test(label)
  }) as HTMLTextAreaElement | undefined
  if (!recallBox) throw new Error('no recall box')
  fireEvent.change(recallBox, { target: { value: recall } })
  fireEvent.click(button('Check my recall'))
  await waitFor(() => expect(roundShown()).not.toBeNull())
  return roundShown()
}

describe('/free-recall across a reload', () => {
  beforeEach(() => {
    window.localStorage.clear()
    apiSend.mockClear()
  })
  afterEach(cleanup)

  it('keeps the passage and continues the round chain after a remount', async () => {
    const first = render(React.createElement(FreeRecallPage))
    const passageBox = document.querySelector('textarea[id="fr-passage"]') as HTMLTextAreaElement
    act(() => {
      fireEvent.change(passageBox, { target: { value: PASSAGE } })
    })

    expect(await scoreOneRound('mitochondria make ATP')).toBe(1)
    fireEvent.click(button('Re-read and try again'))
    expect(await scoreOneRound('electrons pump protons')).toBe(2)

    first.unmount()

    render(React.createElement(FreeRecallPage))
    const restored = document.querySelector('textarea[id="fr-passage"]') as HTMLTextAreaElement
    expect(restored.value).toBe(PASSAGE)
    expect(await scoreOneRound('oxidative phosphorylation')).toBe(3)
  })

  it('starts the chain over when the passage is replaced', async () => {
    render(React.createElement(FreeRecallPage))
    const passageBox = document.querySelector('textarea[id="fr-passage"]') as HTMLTextAreaElement
    act(() => {
      fireEvent.change(passageBox, { target: { value: PASSAGE } })
    })
    expect(await scoreOneRound('mitochondria make ATP')).toBe(1)

    cleanup()
    render(React.createElement(FreeRecallPage))
    const restored = document.querySelector('textarea[id="fr-passage"]') as HTMLTextAreaElement
    act(() => {
      fireEvent.change(restored, {
        target: { value: `${PASSAGE} And a second sentence that makes it different.` },
      })
    })
    expect(await scoreOneRound('a different passage entirely')).toBe(1)
  })
})
