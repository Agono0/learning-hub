/**
 * The quick capture box's decisions, as one surface (spec 17.02 QCP-001 to QCP-012).
 *
 * These drive `/inbox`: every case here is a thing a person can hit with the box in front of them,
 * not a private helper. The order of the questions is the contract - an entry point refuses a kind
 * before a limit is consulted, a limit holds the text instead of discarding it, and the stored body
 * is the logical text unchanged.
 */
import { describe, expect, it } from 'vitest'
import {
  quickCapturePayload,
  quickCaptureView,
  type QuickCaptureInput,
} from '@learning-hub/core/capture/quick-capture'
import {
  BURST_LIMIT_PER_MINUTE,
  DAILY_WARNING_AT,
  LOW_STORAGE_FREE_BYTES,
} from '@learning-hub/core/capture/limits'
import { CAPTURE_FILE_MAX_BYTES } from '@learning-hub/core/capture/detect'

const ROOMY = LOW_STORAGE_FREE_BYTES * 10

function input(overrides: Partial<QuickCaptureInput> = {}): QuickCaptureInput {
  return {
    text: '',
    interfaceDirection: 'ltr',
    directionOverride: null,
    kindOverride: null,
    hasImage: false,
    fileBytes: null,
    recordingStarted: false,
    counters: { lastMinute: 0, today: 0, freeBytes: ROOMY },
    entry: 'app',
    lockScreenSupported: true,
    ...overrides,
  }
}

describe('what the paste is', () => {
  it('reads a bare URL as a link and a URL inside a sentence as text', () => {
    expect(quickCaptureView(input({ text: 'https://example.com/a?b=1' })).kind).toBe('link')
    const inSentence = quickCaptureView(input({ text: 'read https://example.com later' }))
    expect(inSentence.kind).toBe('text')
    expect(inSentence.sourceUrl).toBeNull()
  })

  it('keeps the detection when the person does not override it, and says so', () => {
    const view = quickCaptureView(input({ text: 'https://example.com' }))
    expect(view.kindOverridden).toBe(false)
    expect(view.detection.kind).toBe('link')
  })

  it('takes the person\u2019s override and reports it as an override', () => {
    const view = quickCaptureView(input({ text: 'https://example.com', kindOverride: 'text' }))
    expect(view.kind).toBe('text')
    expect(view.kindOverridden).toBe(true)
    // An overridden link is not filed as a link, so it carries no URL.
    expect(view.sourceUrl).toBeNull()
  })

  it('refuses a file over the limit and names the limit', () => {
    const view = quickCaptureView(input({ fileBytes: CAPTURE_FILE_MAX_BYTES + 1 }))
    expect(view.refusal).not.toBeNull()
    expect(view.refusal?.limitBytes).toBe(CAPTURE_FILE_MAX_BYTES)
    expect(view.canSave).toBe(false)
  })
})

describe('which way the box reads', () => {
  it('follows the text, not the interface', () => {
    const view = quickCaptureView(
      input({ text: '\u0645\u0631\u062d\u0628\u0627', interfaceDirection: 'ltr' }),
    )
    expect(view.direction).toBe('rtl')
    expect(view.directionOverridden).toBe(false)
  })

  it('falls back to the interface direction when the text has no strong character', () => {
    expect(quickCaptureView(input({ text: '123', interfaceDirection: 'rtl' })).direction).toBe(
      'rtl',
    )
  })

  it('lets a per note override win over the detection', () => {
    const view = quickCaptureView(
      input({ text: '\u0645\u0631\u062d\u0628\u0627', directionOverride: 'ltr' }),
    )
    expect(view.direction).toBe('ltr')
    expect(view.directionOverridden).toBe(true)
  })

  it('marks a mixed paste and keeps one run per direction', () => {
    const view = quickCaptureView(input({ text: 'hello \u0645\u0631\u062d\u0628\u0627 world' }))
    expect(view.mixed).toBe(true)
    expect(view.runs.filter((run) => run.direction !== null).length).toBeGreaterThan(1)
    // The stored body is the logical text, unchanged, so nothing is saved twice.
    expect(view.body).toBe('hello \u0645\u0631\u062d\u0628\u0627 world')
  })

  it('isolates a URL inside a sentence for display only', () => {
    const view = quickCaptureView(
      input({
        text: '\u0627\u0642\u0631\u0623 https://example.com \u0628\u0639\u062f\u064a\u0646',
      }),
    )
    expect(view.displayText).toContain('\u2066https://example.com\u2069')
    expect(view.body).not.toContain('\u2066')
  })
})

describe('what a limit does to the box', () => {
  it('holds the text at the burst limit instead of discarding it', () => {
    const view = quickCaptureView(
      input({
        text: 'a note worth keeping',
        counters: { lastMinute: BURST_LIMIT_PER_MINUTE, today: 3, freeBytes: ROOMY },
      }),
    )
    expect(view.limit.kind).toBe('wait')
    expect(view.canSave).toBe(false)
    expect(view.body).toBe('a note worth keeping')
  })

  it('warns at eighty percent of the day and still saves', () => {
    const view = quickCaptureView(
      input({
        text: 'still fine',
        counters: { lastMinute: 0, today: DAILY_WARNING_AT, freeBytes: ROOMY },
      }),
    )
    expect(view.limit).toEqual({ kind: 'warn', atPercent: 80, stillAllowed: true })
    expect(view.canSave).toBe(true)
  })

  it('allows text only when storage is under the floor, and refuses the photo', () => {
    const counters = { lastMinute: 0, today: 0, freeBytes: LOW_STORAGE_FREE_BYTES - 1 }
    const photo = quickCaptureView(input({ hasImage: true, counters }))
    expect(photo.limit).toEqual({ kind: 'allowed', textOnly: true, reason: 'low-storage' })
    expect(photo.canSave).toBe(false)

    const note = quickCaptureView(input({ text: 'a note', counters }))
    expect(note.canSave).toBe(true)
  })
})

describe('what the entry point may take', () => {
  it('refuses a photo from the lock screen before any limit is consulted', () => {
    const view = quickCaptureView(
      input({
        entry: 'lock-screen',
        hasImage: true,
        fileBytes: CAPTURE_FILE_MAX_BYTES + 1,
      }),
    )
    expect(view.entryRefusal?.template).toBe('capture.lock.textOnly')
    expect(view.refusal).toBeNull()
    expect(view.canSave).toBe(false)
    expect(view.mode.showsExistingContent).toBe(false)
  })

  it('takes text from the lock screen and returns to the lock screen', () => {
    const view = quickCaptureView(input({ entry: 'lock-screen', text: 'quick thought' }))
    expect(view.entryRefusal).toBeNull()
    expect(view.canSave).toBe(true)
    expect(view.mode.returnsToLock).toBe(true)
  })

  it('hides the entry point on a device with no lock screen', () => {
    const view = quickCaptureView(
      input({ entry: 'lock-screen', lockScreenSupported: false, text: 'quick thought' }),
    )
    expect(view.mode.visible).toBe(false)
    expect(view.canSave).toBe(false)
  })
})

describe('what gets saved', () => {
  it('sends the URL with a link and nothing else', () => {
    expect(quickCapturePayload(quickCaptureView(input({ text: 'https://example.com/x' })))).toEqual(
      {
        text: 'https://example.com/x',
        sourceUrl: 'https://example.com/x',
      },
    )
  })

  it('sends only text for a note', () => {
    expect(quickCapturePayload(quickCaptureView(input({ text: 'a thought' })))).toEqual({
      text: 'a thought',
    })
  })

  it('will not save an empty box', () => {
    expect(quickCaptureView(input({ text: '   ' })).canSave).toBe(false)
  })
})
