import { describe, expect, it } from 'vitest'
import {
  IMAGE_RULES,
  bundledImageVerdict,
  fitsLongEdge,
  uploadPlan,
} from '../src/ambient/image-rules'

const image = (over: Partial<Parameters<typeof bundledImageVerdict>[0]> = {}) => ({
  format: 'webp' as const,
  bytes: 200_000,
  width: 1920,
  height: 1080,
  ...over,
})

describe('bundledImageVerdict (AMB-955 rules 1 and 2)', () => {
  it('ships WebP and AVIF as they are', () => {
    expect(bundledImageVerdict(image())).toEqual({
      ok: true,
      store: 'webp',
      convert: false,
      notes: [],
    })
    expect(bundledImageVerdict(image({ format: 'avif' }))).toMatchObject({
      ok: true,
      store: 'avif',
    })
  })

  it('keeps PNG only when it needs transparency and stays small', () => {
    expect(
      bundledImageVerdict(image({ format: 'png', hasAlpha: true, bytes: 90 * 1024 })),
    ).toMatchObject({ ok: true, store: 'png' })
    expect(bundledImageVerdict(image({ format: 'png', hasAlpha: false }))).toEqual({
      ok: false,
      reason: 'png-without-transparency',
    })
    expect(
      bundledImageVerdict(image({ format: 'png', hasAlpha: true, bytes: 120 * 1024 })),
    ).toEqual({ ok: false, reason: 'png-too-large' })
  })

  it('converts a JPEG, HEIC or TIFF into the bundle format', () => {
    for (const format of ['jpeg', 'heic', 'tiff'] as const) {
      const verdict = bundledImageVerdict(image({ format }))
      expect(verdict).toMatchObject({ ok: true, store: 'webp', convert: true })
    }
  })

  it('refuses an image past the long edge cap and an unknown format', () => {
    expect(bundledImageVerdict(image({ width: 3000, height: 2000 }))).toEqual({
      ok: false,
      reason: 'over-long-edge',
    })
    expect(bundledImageVerdict(image({ format: 'gif' }))).toEqual({
      ok: false,
      reason: 'unsupported-format',
    })
  })

  it('measures the cap on the long edge either way round', () => {
    expect(fitsLongEdge(2560, 100, IMAGE_RULES.backgroundLongEdge)).toBe(true)
    expect(fitsLongEdge(100, 2561, IMAGE_RULES.backgroundLongEdge)).toBe(false)
  })
})

describe('uploadPlan (AMB-955 rules 3, 6 and 7)', () => {
  it('always stores WebP at the fixed quality', () => {
    expect(uploadPlan(image({ format: 'heic' }))).toEqual({
      ok: true,
      store: 'webp',
      quality: 82,
      firstFrameOnly: false,
      notes: ['original format is not kept'],
    })
  })

  it('keeps the first frame of an animated file and says so', () => {
    const plan = uploadPlan(image({ format: 'gif', animated: true }))
    expect(plan).toMatchObject({ ok: true, firstFrameOnly: true })
    if (plan.ok) expect(plan.notes).toContain('animated: first frame kept')
  })

  it('applies the cap after conversion and shows the resulting size', () => {
    expect(uploadPlan(image(), 3_000_000, 2_500_000)).toEqual({
      ok: false,
      reason: 'converted-too-large',
      resultingBytes: 3_000_000,
    })
    expect(uploadPlan(image(), 2_400_000, 2_500_000)).toMatchObject({ ok: true })
  })

  it('claims no cap before the pipeline has produced a size', () => {
    expect(uploadPlan(image(), undefined, 2_500_000)).toMatchObject({ ok: true })
  })

  it('refuses AVIF as a user upload', () => {
    expect(uploadPlan(image({ format: 'avif' }))).toEqual({
      ok: false,
      reason: 'unsupported-format',
    })
  })
})
