/** The reader's panes and focus rules (spec 18/07 RAX-002). */
import { describe, expect, it } from 'vitest'
import { focusAfterClose, paneForLandmark, readerPanes } from '../src/reading/panes'

describe('reader panes', () => {
  it('names a landmark per pane', () => {
    const panes = readerPanes('ltr')
    expect(panes.map((p) => p.id)).toEqual(['contents', 'annotations', 'text'])
    expect(panes.map((p) => p.landmark)).toEqual(['navigation', 'complementary', 'main'])
    for (const pane of panes) expect(pane.labelKey.startsWith('l6.reader.pane.')).toBe(true)
  })

  it('mirrors the order in a right-to-left document', () => {
    expect(readerPanes('rtl').map((p) => p.id)).toEqual(['text', 'annotations', 'contents'])
  })

  it('finds a pane by its landmark', () => {
    expect(paneForLandmark('main')?.id).toBe('text')
    expect(paneForLandmark('navigation')?.id).toBe('contents')
  })
})

describe('focus after a pane closes', () => {
  it('returns to the trigger for a toggle', () => {
    expect(focusAfterClose('toggle')).toBe('trigger')
  })

  it('lands on the heading after a jump', () => {
    expect(focusAfterClose('jump')).toBe('heading')
  })

  it('falls back to the text when a resize closed the pane', () => {
    expect(focusAfterClose('resize')).toBe('text')
  })
})
