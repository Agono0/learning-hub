/** Responsive preview (DSG-906). */
import { describe, expect, it } from 'vitest'
import {
  DEVICE_FRAMES,
  PREVIEW_MAX_WIDTH,
  PREVIEW_MIN_WIDTH,
  SNAP_TOLERANCE_PX,
  frameWidth,
  previewLabel,
  previewPlan,
  previewScale,
  scrubWidth,
} from '../src/designer/preview'

describe('scrubber', () => {
  it('clamps to the range and snaps to breakpoint edges within four pixels', () => {
    expect(SNAP_TOLERANCE_PX).toBe(4)
    expect(PREVIEW_MIN_WIDTH).toBe(320)
    expect(PREVIEW_MAX_WIDTH).toBe(1920)
    expect(scrubWidth(200)).toBe(320)
    expect(scrubWidth(2000)).toBe(1920)
    expect(scrubWidth(482)).toBe(480)
    expect(scrubWidth(485)).toBe(485)
    expect(scrubWidth(1097)).toBe(1100)
    expect(scrubWidth(1443)).toBe(1440)
  })

  it('shows the breakpoint name and reflow step', () => {
    expect(previewLabel(1200)).toEqual({ breakpoint: 'lg', reflowStep: 3 })
    expect(previewLabel(360).breakpoint).toBe('xs')
  })

  it('scales when the preview is wider than the editor area', () => {
    expect(previewScale(800, 1000)).toEqual({ scale: 1, scrolls: false })
    expect(previewScale(1600, 800)).toEqual({ scale: 0.5, scrolls: true })
  })
})

describe('frames', () => {
  it('offers named presets that can be overridden locally', () => {
    expect(DEVICE_FRAMES.map((f) => f.id)).toEqual([
      'small-phone',
      'large-phone',
      'tablet',
      'laptop',
      'desktop',
    ])
    expect(frameWidth('tablet')).toBe(834)
    expect(frameWidth('tablet', { tablet: 900 })).toBe(900)
    expect(frameWidth('unknown-frame')).toBe(320)
  })
})

describe('read only preview', () => {
  it('writes nothing and hides personal widgets on a public layout', () => {
    const widgets = [
      { id: 'due', personal: true },
      { id: 'shared', personal: false },
      { id: 'broken', personal: false, error: 'boom' },
    ]
    expect(previewPlan(widgets)).toMatchObject({ readOnly: true, writes: false })
    expect(previewPlan(widgets).widgets).toHaveLength(3)
    expect(previewPlan(widgets, { publicLayout: true }).widgets.map((w) => w.id)).toEqual([
      'shared',
      'broken',
    ])
  })
})
