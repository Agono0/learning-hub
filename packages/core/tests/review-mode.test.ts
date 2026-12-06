import { describe, expect, it } from 'vitest'
import {
  DEFAULT_MODE,
  DOCUMENT_TOOLS,
  REVIEW_TOOLS,
  allowedTools,
  bannerKey,
  isToolAllowed,
  modeOf,
  originalEditable,
  setMode,
  textEditOffered,
  toolRefusal,
} from '../src/reading/review-mode'

describe('review mode', () => {
  it('keeps only the marking tools in review mode', () => {
    expect(allowedTools('review')).toEqual(REVIEW_TOOLS)
    expect(allowedTools('review')).toEqual(['comment', 'highlight', 'stamp', 'ink'])
  })

  it('offers every tool in read mode', () => {
    expect(allowedTools('read')).toEqual(DOCUMENT_TOOLS)
    expect(isToolAllowed('read', 'textEdit')).toBe(true)
  })

  it('refuses a text edit in review mode and says why', () => {
    expect(toolRefusal('review', 'textEdit')).toBe('text-edit-in-review')
    expect(toolRefusal('review', 'highlight')).toBeNull()
    expect(toolRefusal('read', 'textEdit')).toBeNull()
  })

  it('never lets a review-mode document change its original', () => {
    expect(originalEditable('review')).toBe(false)
    expect(textEditOffered('review')).toBe(false)
    expect(originalEditable('read')).toBe(true)
  })

  it('defaults a document with no recorded mode to read', () => {
    expect(modeOf({}, 'doc-1')).toBe(DEFAULT_MODE)
    expect(DEFAULT_MODE).toBe('read')
  })

  it('sets the mode of one document and leaves the others alone', () => {
    const modes = setMode(setMode({}, 'doc-1', 'review'), 'doc-2', 'review')
    const next = setMode(modes, 'doc-2', 'read')
    expect(modeOf(next, 'doc-1')).toBe('review')
    expect(modeOf(next, 'doc-2')).toBe('read')
  })

  it('shows a banner only while the mode is on', () => {
    expect(bannerKey('review')).toBe('review.banner.on')
    expect(bannerKey('read')).toBeNull()
  })
})
