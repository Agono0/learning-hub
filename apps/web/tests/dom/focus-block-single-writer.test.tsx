/**
 * One block, one writer.
 *
 * The card is the page's only surface: before a block it takes the task and the length and asks the
 * page to start, and while a block runs the locked screen renders inside the same card, so the clock
 * never leaves the page. What this test protects is the half that is easy to break later: the card
 * renders and asks, it never sends. Session state - start, tick, settle, and the queue that holds a
 * settlement the network could not take - belongs to the page's global timer, and a card that grows
 * a request of its own would be a second writer of the thing the page is honest about.
 */
import React from 'react'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

const transport = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
const net = vi.hoisted(() => ({ fetch: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: transport.get, apiSend: transport.send }
})

import { FocusBlockCard } from '../../src/components/focus/FocusBlockCard'
import { fileURLToPath } from 'node:url'

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

// A block that started a minute ago, so the clock is read the way the page reads it.
const session = {
  id: 41,
  startedAt: new Date(Date.now() - 60_000).toISOString(),
  plannedMinutes: 25,
  task: 'Chapter 4 problem set',
}

function renderDraft(onStart = vi.fn()) {
  render(
    <FocusBlockCard
      minutes={25}
      onMinutes={() => {}}
      task="Chapter 4 problem set"
      onTask={() => {}}
      onStart={onStart}
      starting={false}
      locale="en"
    />,
  )
  return onStart
}

function renderRunning(onEnd = vi.fn()) {
  render(
    <FocusBlockCard
      minutes={25}
      onMinutes={() => {}}
      task="Chapter 4 problem set"
      onTask={() => {}}
      onStart={() => {}}
      starting={false}
      locale="en"
      running={{ session, secondsLeft: 600, phase: 'running', onEnd }}
    />,
  )
  return onEnd
}

beforeEach(() => {
  window.localStorage.clear()
  transport.get.mockReset()
  transport.send.mockReset()
  net.fetch.mockReset()
  vi.stubGlobal('fetch', net.fetch)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('FocusBlockCard', () => {
  it('takes the task and the length, and asks the page to start instead of starting', () => {
    const onStart = renderDraft()
    expect(document.querySelector('[data-focus-block="draft"]')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /start|focus\.block\.start/i }))
    expect(onStart).toHaveBeenCalledTimes(1)
    expect(transport.send).not.toHaveBeenCalled()
    expect(transport.get).not.toHaveBeenCalled()
    expect(net.fetch).not.toHaveBeenCalled()
  })

  it('is the same one card while a block runs, with the clock inside it', () => {
    renderRunning()
    const block = document.querySelector('[data-focus-block="running"]')
    expect(block).toBeTruthy()
    // The clock is in the block, not in a second surface beside it. The panel reads
    // the end time the lock record holds, so the exact minute is not asserted here.
    expect(block?.textContent).toMatch(/\d{1,3}:\d\d/)
    expect(block?.textContent).toContain('Chapter 4 problem set')
    // One surface, one title: the locked screen no longer draws its own heading.
    expect(screen.getAllByRole('heading')).toHaveLength(1)
    expect(transport.send).not.toHaveBeenCalled()
    expect(transport.get).not.toHaveBeenCalled()
    expect(net.fetch).not.toHaveBeenCalled()
  })

  it('asks the exit question inline, with the clock still on screen', () => {
    renderRunning()
    fireEvent.click(document.querySelector('#focus-lock-exit') as HTMLElement)
    const dialog = document.querySelector('[role="dialog"]')
    expect(dialog).toBeTruthy()
    // Inline: the question sits inside the block, and no scrim covers the clock.
    expect(dialog?.closest('[data-focus-block="running"]')).toBeTruthy()
    expect(document.querySelector('[data-focus-block="running"]')?.textContent).toMatch(
      /\d{1,3}:\d\d/,
    )
  })

  it('ends through the page: both answers hand the decision back, neither sends anything', () => {
    const onEnd = renderRunning()
    fireEvent.click(document.querySelector('#focus-lock-exit') as HTMLElement)
    const answers = Array.from(document.querySelectorAll('[role="dialog"] button'))
    expect(answers).toHaveLength(2)
    // "end" leaves the elapsed time out of the record, "end and keep" keeps it.
    fireEvent.click(answers[0])
    expect(onEnd).toHaveBeenLastCalledWith(false)
    expect(transport.send).not.toHaveBeenCalled()
    expect(net.fetch).not.toHaveBeenCalled()
  })

  it('keeps the elapsed time when the answer that keeps it is chosen', () => {
    const onEnd = renderRunning()
    fireEvent.click(document.querySelector('#focus-lock-exit') as HTMLElement)
    const answers = Array.from(document.querySelectorAll('[role="dialog"] button'))
    fireEvent.click(answers[1])
    expect(onEnd).toHaveBeenLastCalledWith(true)
  })

  it('leaves the field on Escape before a block runs, rather than advertising a key that does nothing', () => {
    renderDraft()
    const field = document.querySelector('input[enterKeyHint="done"]') as HTMLInputElement
    field.focus()
    expect(document.activeElement).toBe(field)
    fireEvent.keyDown(field, { key: 'Escape' })
    expect(document.activeElement).not.toBe(field)
  })

  it('comes back as the draft form, task kept, when the block ends', () => {
    const onEnd = vi.fn()
    const props = {
      minutes: 25,
      onMinutes: () => {},
      task: 'Chapter 4 problem set',
      onTask: () => {},
      onStart: () => {},
      starting: false,
      locale: 'en',
    }
    const { rerender } = render(
      <FocusBlockCard
        {...props}
        running={{ session, secondsLeft: 600, phase: 'running', onEnd }}
      />,
    )
    fireEvent.click(document.querySelector('#focus-lock-exit') as HTMLElement)
    fireEvent.click(Array.from(document.querySelectorAll('[role="dialog"] button'))[1])
    expect(onEnd).toHaveBeenLastCalledWith(true)
    // The page clears the session; the block is the same card, back in its draft form.
    rerender(<FocusBlockCard {...props} running={null} />)
    expect(document.querySelector('[data-focus-block="draft"]')).toBeTruthy()
    const field = document.querySelector('input[enterKeyHint="done"]') as HTMLInputElement
    expect(field.value).toBe('Chapter 4 problem set')
    // And it says how the block it just ended actually ended.
    expect(document.querySelector('[data-focus-lock-outcome]')).toBeTruthy()
  })

  it('has no writer of its own: no transport, no fetch, no mutation', () => {
    for (const file of ['FocusBlockCard.tsx', 'FocusLockPanel.tsx']) {
      const source = readFileSync(path.join(WEB, 'src/components/focus', file), 'utf8')
      for (const forbidden of ['fetch(', 'apiSend', 'apiGet', 'XMLHttpRequest', 'useMutation']) {
        expect(source, `${file} must not carry ${forbidden}`).not.toContain(forbidden)
      }
    }
  })
})
