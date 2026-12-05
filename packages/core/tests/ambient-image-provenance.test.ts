import { describe, expect, it } from 'vitest'
import {
  IMAGE_VARIANTS,
  imageRecord,
  metadataPolicy,
  remoteDeletionSupported,
  removeImage,
  sharePlan,
} from '../src/ambient/image-provenance'

describe('user images: provenance and takedown (AMB-953)', () => {
  it('records how the image arrived, when, and its hash, without the file name', () => {
    const record = imageRecord('h-1', 'paste', '2026-12-01')
    expect(record).toEqual({
      hash: 'h-1',
      source: 'paste',
      addedAt: '2026-12-01',
      variants: ['full', 'thumbnail', 'blurred-placeholder'],
    })
    expect(Object.keys(record)).not.toContain('fileName')
    expect(IMAGE_VARIANTS).toHaveLength(3)
  })

  it('deletes every variant on removal and falls the scene back to a gradient', () => {
    const out = removeImage(imageRecord('h-1', 'picker', '2026-12-01'))
    expect(out.deleted).toEqual(['full', 'thumbnail', 'blurred-placeholder'])
    expect(out.sceneFallback).toBe('gradient')
    expect(out.remoteDeletionAttempted).toBe(false)
  })

  it('carries image bytes only when the user ticked the box', () => {
    const images = [imageRecord('h-1', 'drag', '2026-12-01')]
    expect(sharePlan({ withAttachments: false, images })).toEqual({
      includesImageBytes: false,
      listed: [],
      requiresConfirmation: false,
    })
    const withImages = sharePlan({ withAttachments: true, images })
    expect(withImages.includesImageBytes).toBe(true)
    expect(withImages.listed).toEqual([{ hash: 'h-1' }])
    expect(withImages.requiresConfirmation).toBe(true)
  })

  it('never attempts remote deletion and never keeps metadata', () => {
    expect(remoteDeletionSupported()).toBe(false)
    expect(metadataPolicy()).toEqual({
      readIntoRecord: false,
      stripOnReencode: true,
      keepsGps: false,
    })
  })
})
