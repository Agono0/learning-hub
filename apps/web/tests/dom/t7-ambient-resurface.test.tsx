/**
 * Unit T7: the three surfaces a person opens. The room strip draws the generated fallback when the
 * scene's pack is not installed, the resume shelf keeps a place and hides a finished document from
 * the continue card, the excerpt library cuts a selection into a cited excerpt and exports it, and
 * the ambient face draws the empty-screen plan with its one-time hint.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { RoomScenePanel } from '../../src/components/ambient/RoomScenePanel'
import { AmbientFace } from '../../src/components/ambient/AmbientFace'
import { ResumePanel } from '../../src/components/ResumePanel'
import { ExcerptsPanel } from '../../src/components/ExcerptsPanel'

beforeEach(() => {
  window.localStorage.clear()
  window.matchMedia =
    window.matchMedia ??
    ((q: string) =>
      ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }) as never)
})
afterEach(() => cleanup())

describe('room scene panel', () => {
  it('draws the generated version when the host scene pack is not installed, and the own choice wins', () => {
    window.localStorage.setItem(
      'ambient.room',
      JSON.stringify({ room: { sceneRef: 'rain-pack', pendingSceneRef: null } }),
    )
    const { rerender } = render(<RoomScenePanel scenes={[{ id: 'rain-pack', name: 'Rain' }]} />)
    const statuses = () => screen.getAllByRole('status')
    expect(statuses()[0]!.getAttribute('data-source')).toBe('host-scene')
    // the pack is removed from this device
    rerender(<RoomScenePanel scenes={[{ id: 'forest', name: 'Forest' }]} />)
    expect(statuses()[0]!.getAttribute('data-source')).toBe('synthesized-fallback')
    fireEvent.change(screen.getByLabelText('My own scene'), { target: { value: 'forest' } })
    expect(statuses()[0]!.getAttribute('data-source')).toBe('local-override')
  })

  it('backs off after a drop reported by the room, stops at a manual retry after six, and never rejoins a left room', () => {
    render(<RoomScenePanel scenes={[]} />)
    const conn = () => screen.getAllByRole('status')[1]!
    const drop = () => act(() => void window.dispatchEvent(new Event('room.failed')))
    drop()
    expect(conn().getAttribute('data-action')).toBe('retry')
    for (let i = 0; i < 5; i += 1) drop()
    expect(conn().getAttribute('data-action')).toBe('manual-retry')
    fireEvent.click(screen.getByText('Try again'))
    expect(conn().getAttribute('data-action')).toBe('retry')
    expect(screen.queryByText('Try again')).toBeNull()
    drop()
    fireEvent.click(screen.getByLabelText('I left this room'))
    expect(conn().getAttribute('data-action')).toBe('stay-out')
    act(() => void window.dispatchEvent(new Event('room.reconnect')))
    expect(conn().getAttribute('data-action')).toBe('stay-out')
  })
})

describe('resume shelf', () => {
  it('keeps a place, offers it on the continue card, and a finished document leaves the card', () => {
    render(<ResumePanel />)
    fireEvent.change(screen.getByLabelText('Document title'), {
      target: { value: 'Learning Science' },
    })
    fireEvent.click(screen.getByText('Track a document'))
    expect(screen.getAllByText('Learning Science').length).toBeGreaterThan(0)
    expect(screen.getByText('Continue reading')).toBeTruthy()
    fireEvent.click(screen.getByText('Mark finished'))
    expect(screen.queryByText('Continue reading')).toBeNull()
    expect(screen.getByText('Finished')).toBeTruthy()
    fireEvent.click(screen.getByText('Mark unfinished'))
    expect(screen.getByText('Continue reading')).toBeTruthy()
  })

  it('asks which place to keep when another device is far apart, then remembers the answer', () => {
    render(<ResumePanel />)
    fireEvent.change(screen.getByLabelText('Document title'), { target: { value: 'Book' } })
    fireEvent.click(screen.getByText('Track a document'))
    vi.useFakeTimers()
    fireEvent.change(screen.getByLabelText('Position in the document'), { target: { value: '5' } })
    act(() => void vi.advanceTimersByTime(60000))
    vi.useRealTimers()
    fireEvent.click(screen.getAllByText('Open')[0]!)
    fireEvent.change(screen.getByLabelText('Position on your other device (%)'), {
      target: { value: '70' },
    })
    const callout = screen.getByText('Two places in this document. Where do you want to go?')
    expect(callout).toBeTruthy()
    fireEvent.click(screen.getByText('Stay here (5%)'))
    expect(screen.queryByText('Two places in this document. Where do you want to go?')).toBeNull()
  })

  it('records history only while it is on', () => {
    render(<ResumePanel />)
    fireEvent.click(screen.getByLabelText('Record reading history'))
    expect(screen.getByText('Reading history is off, so nothing is recorded.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Document title'), { target: { value: 'Quiet' } })
    fireEvent.click(screen.getByText('Track a document'))
    const history = screen.getByText('Reading history').parentElement!
    expect(within(history).queryByText(/· Quiet/)).toBeNull()
  })
})

describe('excerpt library', () => {
  it('cuts a selection into a cited excerpt and exports the collection with its comment', async () => {
    const urls: Blob[] = []
    URL.createObjectURL = ((b: Blob) => (urls.push(b), 'blob:x')) as never
    URL.revokeObjectURL = (() => undefined) as never
    HTMLAnchorElement.prototype.click = () => undefined
    render(<ExcerptsPanel />)
    fireEvent.change(screen.getByLabelText('Source title'), {
      target: { value: 'Learning Science' },
    })
    fireEvent.change(screen.getByLabelText('Author'), { target: { value: 'Ada Reed' } })
    fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2021' } })
    const area = screen.getByLabelText(
      'Paste the source text, then select a passage',
    ) as HTMLTextAreaElement
    fireEvent.change(area, {
      target: { value: 'Spacing beats cramming. Retrieval beats rereading.' },
    })
    fireEvent.click(screen.getByText('Save source'))
    fireEvent.click(screen.getByText('Excerpt the selection'))
    expect(screen.getByText('Select a passage first.')).toBeTruthy()
    area.setSelectionRange(0, 23)
    fireEvent.change(screen.getByLabelText('Page'), { target: { value: 'p. 4' } })
    fireEvent.click(screen.getByText('Excerpt the selection'))
    expect(screen.getByText('Spacing beats cramming.', { selector: 'blockquote' })).toBeTruthy()
    expect(screen.getByText('Learning Science, Ada Reed, 2021, p. 4')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Comment'), { target: { value: 'Core claim' } })
    fireEvent.change(screen.getByLabelText('Collection name'), { target: { value: 'Week 1' } })
    fireEvent.click(screen.getByText('Create collection'))
    fireEvent.click(screen.getByText('Add to Week 1'))
    fireEvent.click(screen.getByText('Export'))
    const text = await urls[0]!.text()
    expect(text).toContain('> Spacing beats cramming.')
    expect(text).toContain('Core claim')
  })
})

describe('ambient face', () => {
  it('draws the clock and the one-time hint on the empty screen, and the hint goes away when dismissed', () => {
    render(<AmbientFace timerText={null} sessionRunning={false} notes={[]} empty />)
    expect(screen.getByTestId('ambient-clock').textContent).toMatch(/\d/)
    expect(screen.getByText(/Open Scenes to change/)).toBeTruthy()
    act(() => fireEvent.click(screen.getByText('Got it')))
    expect(screen.queryByText(/Open Scenes to change/)).toBeNull()
  })

  it('draws the clock in Arabic-Indic digits when the numeral setting asks for them', () => {
    // The clock has no numeral switch of its own (spec 13.11): it follows `language.numerals`, so
    // an Arabic session that chose Arabic-Indic digits gets them here too. Before the bridge the
    // clock's own default ('locale') resolved `ar` to Western digits and this read 02:48.
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    window.localStorage.setItem('language.numerals', JSON.stringify('arab'))
    render(<AmbientFace timerText={null} sessionRunning={false} notes={[]} empty />)
    const clock = screen.getByTestId('ambient-clock').textContent ?? ''
    expect(clock).toMatch(/[\u0660-\u0669]/)
    expect(clock).not.toMatch(/[0-9]/)
  })
})
