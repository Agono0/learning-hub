import { describe, expect, it } from 'vitest'
import {
  BASE_WIDTHS,
  DEFAULT_CURVE,
  HOVER_DEFAULT,
  SNAP_DEFAULT,
  SHAPES,
  curveForDevice,
  hoverPreview,
  saveCurve,
  searchHandwriting,
  setManualText,
  showTestPad,
  snapShape,
  strokeWidth,
  undoSnape,
  type Point,
} from '../src/penhints'

describe('HNG-001 pen pressure', () => {
  it('pressure_0_gives_0_4x', () => {
    expect(strokeWidth(BASE_WIDTHS.medium, 0, 'pen')).toBeCloseTo(1.6, 10)
  })

  it('pressure_1_gives_1_6x', () => {
    expect(strokeWidth(BASE_WIDTHS.medium, 1, 'pen')).toBeCloseTo(6.4, 10)
  })

  it('mouse_ignores_pressure', () => {
    expect(strokeWidth(BASE_WIDTHS.medium, 0.5, 'mouse')).toBe(BASE_WIDTHS.medium)
    expect(strokeWidth(BASE_WIDTHS.medium, 1, 'mouse')).toBe(BASE_WIDTHS.medium)
  })

  it('touch_ignores_pressure', () => {
    expect(strokeWidth(BASE_WIDTHS.thick, 0.9, 'touch')).toBe(BASE_WIDTHS.thick)
  })

  it('curve_presets_ordered_light_lt_normal_lt_firm_at_pressure_0_5', () => {
    const light = strokeWidth(BASE_WIDTHS.medium, 0.5, 'pen', 'light')
    const normal = strokeWidth(BASE_WIDTHS.medium, 0.5, 'pen', 'normal')
    const firm = strokeWidth(BASE_WIDTHS.medium, 0.5, 'pen', 'firm')
    expect(light).toBeLessThan(normal)
    expect(normal).toBeLessThan(firm)
  })

  it('clamps a pressure outside 0 to 1 and survives a non finite one', () => {
    expect(strokeWidth(BASE_WIDTHS.medium, 2, 'pen')).toBeCloseTo(6.4, 10)
    expect(strokeWidth(BASE_WIDTHS.medium, Number.NaN, 'pen')).toBeCloseTo(
      strokeWidth(BASE_WIDTHS.medium, 0.5, 'pen'),
      10,
    )
  })

  it('shows the test pad only once a pen has been seen', () => {
    expect(showTestPad(['touch', 'mouse'])).toBe(false)
    expect(showTestPad(['touch', 'pen'])).toBe(true)
  })

  it('keeps the curve per device and defaults to normal', () => {
    const prefs = saveCurve(saveCurve([], 'ipad', 'firm'), 'pixel', 'light')
    expect(curveForDevice(prefs, 'ipad')).toBe('firm')
    expect(curveForDevice(prefs, 'pixel')).toBe('light')
    expect(curveForDevice(prefs, 'unknown')).toBe(DEFAULT_CURVE)
    expect(saveCurve(prefs, 'ipad', 'light')).toHaveLength(2)
  })
})

describe('HNG-002 hover preview', () => {
  it('previews for a hovering pen at the tool width', () => {
    expect(hoverPreview(HOVER_DEFAULT, 'pen', 4)).toEqual({ size: 4, animated: true })
  })

  it('gives no preview when it is turned off, or for a finger', () => {
    expect(hoverPreview({ ...HOVER_DEFAULT, enabled: false }, 'pen', 4)).toBeNull()
    expect(hoverPreview(HOVER_DEFAULT, 'touch', 4)).toBeNull()
  })

  it('drops the animation when motion is reduced', () => {
    expect(hoverPreview({ ...HOVER_DEFAULT, reducedMotion: true }, 'pen', 4)).toEqual({
      size: 4,
      animated: false,
    })
  })
})

describe('HNG-003 shape snapping', () => {
  const line: Point[] = [
    { x: 0, y: 0 },
    { x: 0.3, y: 0.01 },
    { x: 0.6, y: 0 },
    { x: 0.9, y: 0.02 },
  ]

  it('offers nothing before the hold time', () => {
    expect(snapShape(line, SNAP_DEFAULT.holdMs - 1).shape).toBeNull()
  })

  it('snaps a straight stroke to a line after the hold', () => {
    expect(snapShape(line, SNAP_DEFAULT.holdMs).shape).toBe('line')
  })

  it('snaps a closed stroke with corners to a rectangle', () => {
    const box: Point[] = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 0.8 },
      { x: 0, y: 0.8 },
      { x: 0, y: 0 },
    ]
    expect(snapShape(box, 1000).shape).toBe('rectangle')
  })

  it('snaps a closed round stroke to a circle', () => {
    const circle: Point[] = Array.from({ length: 17 }, (_, i) => {
      const angle = (i / 16) * Math.PI * 2
      return { x: 0.5 + 0.5 * Math.cos(angle), y: 0.5 + 0.5 * Math.sin(angle) }
    })
    expect(snapShape(circle, 1000).shape).toBe('circle')
  })

  it('offers nothing for a scribble that is neither closed nor straight', () => {
    const scribble: Point[] = [
      { x: 0, y: 0 },
      { x: 0.5, y: 0.5 },
      { x: 0.1, y: 0.9 },
      { x: 0.6, y: 0.2 },
    ]
    expect(snapShape(scribble, 1000).shape).toBeNull()
  })

  it('does nothing when snapping is off, and the undo keeps the drawn stroke', () => {
    expect(snapShape(line, 1000, { ...SNAP_DEFAULT, enabled: false }).shape).toBeNull()
    const result = snapShape(line, 1000)
    expect(undoSnape(result.previous)).toEqual(line)
    expect(SHAPES).toEqual(['line', 'rectangle', 'circle'])
  })
})

describe('HNG-004 handwriting search', () => {
  const notes = [
    { id: 'a', ocrText: 'retrieval practice works', confidence: 0.9 },
    { id: 'b', ocrText: 'spacing effect', confidence: 0.3 },
    { id: 'c', ocrText: 'unreadable', confidence: 0.8, manualText: 'التباعد' },
  ]

  it('finds a note by its recognised text', () => {
    const hits = searchHandwriting(notes, 'retrieval')
    expect(hits).toHaveLength(1)
    expect(hits[0]).toMatchObject({ noteId: 'a', matchedIn: 'ocr' })
  })

  it('does not offer a low confidence guess as a match', () => {
    expect(searchHandwriting(notes, 'spacing')).toHaveLength(0)
    expect(searchHandwriting(notes, 'spacing', 0.2)).toHaveLength(1)
  })

  it('prefers the text the reader typed over the recognised text', () => {
    const hits = searchHandwriting(notes, 'التباعد')
    expect(hits[0]).toMatchObject({ noteId: 'c', matchedIn: 'manual', confidence: 1 })
  })

  it('sets a manual overlay without touching the recognised text', () => {
    const updated = setManualText(notes, 'a', 'spaced retrieval')
    expect(updated[0]!.manualText).toBe('spaced retrieval')
    expect(updated[0]!.ocrText).toBe('retrieval practice works')
  })
})
