/** What leaves the device when an item is published (MKT-021.1 and MKT-021.2). */
import { describe, expect, it } from 'vitest'
import {
  PUBLISH_FIELDS,
  payloadPreview,
  publishGate,
  screenshotPlan,
  type PublishDraft,
} from '../src/marketplace/publish-preview'

const draft: PublishDraft = {
  name: 'Calm for exams',
  description: 'A quiet theme for long revision nights.',
  tags: ['calm', 'dark'],
  license: 'CC-BY-4.0',
  screenshotBytes: 24_000,
  document: '{"v":1}',
}

describe('payload preview', () => {
  it('lists every field with its size and the total', () => {
    const preview = payloadPreview(draft)
    expect(preview.fields.map((entry) => entry.field)).toEqual([...PUBLISH_FIELDS])
    expect(preview.totalBytes).toBe(preview.fields.reduce((total, entry) => total + entry.bytes, 0))
    expect(preview.requiresConfirm).toBe(true)
  })

  it('counts bytes, not characters, so Arabic text is sized correctly', () => {
    const arabic = payloadPreview({ ...draft, name: 'هدوء' })
    expect(arabic.fields[0].bytes).toBe(8)
  })

  it('keeps the field order the form shows', () => {
    expect(PUBLISH_FIELDS[0]).toBe('name')
    expect(PUBLISH_FIELDS.at(-1)).toBe('document')
  })
})

describe('publish gate', () => {
  it('lets a clean, confirmed draft with a screenshot through', () => {
    expect(publishGate(draft, true)).toEqual({ allowed: true, blocked: [] })
  })

  it('refuses to send before the user confirms the preview', () => {
    expect(publishGate(draft, false)).toEqual({ allowed: false, blocked: ['not_confirmed'] })
  })

  it('blocks free text that fails content safety', () => {
    expect(publishGate({ ...draft, name: 'free scam pack' }, true).blocked).toEqual(['unsafe_text'])
    expect(publishGate({ ...draft, description: 'click here, malware' }, true).blocked).toEqual([
      'unsafe_text',
    ])
  })

  it('blocks a draft with no locally rendered screenshot', () => {
    expect(publishGate({ ...draft, screenshotBytes: 0 }, true).blocked).toEqual(['no_screenshot'])
  })

  it('reports every block at once', () => {
    expect(publishGate({ ...draft, screenshotBytes: 0 }, false)).toEqual({
      allowed: false,
      blocked: ['no_screenshot', 'not_confirmed'],
    })
  })
})

describe('screenshot', () => {
  it('is rendered on the device with no network', () => {
    expect(screenshotPlan()).toEqual({ width: 1200, height: 630, network: false })
  })
})
