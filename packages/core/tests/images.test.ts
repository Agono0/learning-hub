/**
 * @file packages/core/tests/images.test.ts
 * @description Thumbnails in a long list (LDG-006).
 */

import { describe, expect, it } from 'vitest'
import {
  MAX_THUMBNAIL_WIDTH,
  MIN_THUMBNAIL_WIDTH,
  planThumbnails,
  thumbnailPlaceholder,
  thumbnailWidth,
} from '../src/large/images'

describe('thumbnailWidth', () => {
  it('covers the physical pixels of a dense screen', () => {
    expect(thumbnailWidth({ cssWidth: 100, devicePixelRatio: 2 })).toBe(200)
  })

  it('caps the width so a retina screen does not ask for a huge source', () => {
    expect(thumbnailWidth({ cssWidth: 400, devicePixelRatio: 3 })).toBe(MAX_THUMBNAIL_WIDTH)
  })

  it('never asks for less than the minimum', () => {
    expect(thumbnailWidth({ cssWidth: 0, devicePixelRatio: 1 })).toBe(MIN_THUMBNAIL_WIDTH)
  })
})

describe('planThumbnails', () => {
  it('keeps the loaded rows inside the window and releases the rest', () => {
    expect(planThumbnails({ loaded: [0, 1, 2, 3, 40, 41], startIndex: 1, endIndex: 3 })).toEqual({
      keep: [1, 2],
      release: [0, 3, 40, 41],
    })
  })

  it('releases nothing when the window covers everything loaded', () => {
    expect(planThumbnails({ loaded: [0, 1], startIndex: 0, endIndex: 20 })).toEqual({
      keep: [0, 1],
      release: [],
    })
  })

  it('has nothing to do for an empty list', () => {
    expect(planThumbnails({ loaded: [], startIndex: 0, endIndex: 0 })).toEqual({
      keep: [],
      release: [],
    })
  })
})

describe('thumbnailPlaceholder', () => {
  it('keeps the alternative text while the picture is missing', () => {
    expect(thumbnailPlaceholder('Cover of the calculus notes')).toEqual({
      text: 'a16.large.imageLoading',
      alt: 'Cover of the calculus notes',
    })
  })

  it('leaves a decorative image without a label', () => {
    expect(thumbnailPlaceholder('')).toEqual({ text: null, alt: '' })
  })
})
