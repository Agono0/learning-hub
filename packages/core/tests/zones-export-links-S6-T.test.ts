/** ZNE-004 region pictures and ZNE-005 note link checks (section 6 slice S6-T; INK zones decision in PR #2088). */
import { describe, expect, it } from 'vitest'
import type { InkStroke } from '../src/ink/index'
import {
  MAX_NOTES_PER_REGION,
  MAX_REGION_IMAGE_PX,
  checkNoteLink,
  deadNoteIds,
  fileSlug,
  isNoteId,
  regionFilename,
  regionImage,
  regionImages,
  type Region,
} from '../src/zones/index'

const page = { width: 1000, height: 640 }
const region = (id: string, over: Partial<Region> = {}): Region => ({
  id,
  page: 0,
  label: 'Cell membrane',
  kind: 'diagram',
  rect: { x: 0.1, y: 0.25, w: 0.3, h: 0.25 },
  text: '',
  noteIds: [],
  ...over,
})
const stroke = (id: string, x: number, y: number): InkStroke => ({
  id,
  kind: 'pen',
  color: '#112233',
  width: 3,
  points: [
    { x, y, p: 0.5, t: 0 },
    { x: x + 20, y: y + 20, p: 0.5, t: 10 },
  ],
})

describe('region picture (ZNE-004)', () => {
  it('crops the page to the rectangle in pixels, on a white ground, scaled 2x', () => {
    const made = regionImage(region('a'), [stroke('s', 120, 170)], page)
    expect(made.ok).toBe(true)
    if (!made.ok) return
    const { image } = made
    expect(image.width).toBe(600)
    expect(image.height).toBe(320)
    expect(image.svg).toContain('viewBox="100 160 300 160"')
    expect(image.svg).toContain('fill="#ffffff"')
    expect(image.svg).toContain('stroke="#112233"')
  })

  it('takes caption from the label and alt text from the label and the page as a reader counts it', () => {
    const made = regionImage(region('a', { page: 2 }), [], page)
    if (!made.ok) throw new Error('expected a picture')
    expect(made.image.caption).toBe('Cell membrane')
    expect(made.image.alt).toBe('Cell membrane on page 3')
    expect(made.image.svg).toContain('<title>Cell membrane on page 3</title>')
  })

  it('escapes markup in a label so the picture stays valid', () => {
    const made = regionImage(region('a', { label: 'a <b> & "c"' }), [], page)
    if (!made.ok) throw new Error('expected a picture')
    expect(made.image.svg).toContain('a &lt;b&gt; &amp; &quot;c&quot;')
    expect(made.image.svg).not.toContain('<b>')
  })

  it('never exceeds the longest side limit', () => {
    const huge = { width: 100000, height: 100000 }
    const made = regionImage(region('a', { rect: { x: 0, y: 0, w: 1, h: 1 } }), [], huge)
    if (!made.ok) throw new Error('expected a picture')
    expect(Math.max(made.image.width, made.image.height)).toBeLessThanOrEqual(MAX_REGION_IMAGE_PX)
  })

  it('refuses a region with no pixels', () => {
    expect(regionImage(region('a', { rect: { x: 0.5, y: 0.5, w: 0, h: 0.2 } }), [], page)).toEqual({
      ok: false,
      error: 'empty_crop',
    })
  })

  it('exports a batch in reading order with numbered file names and names the skipped', () => {
    const regions = [
      region('low', { label: 'Low', rect: { x: 0.1, y: 0.7, w: 0.2, h: 0.2 } }),
      region('p2', { page: 1, label: 'Next page' }),
      region('right', { label: 'Right', rect: { x: 0.6, y: 0.1, w: 0.2, h: 0.2 } }),
      region('left', { label: 'Left', rect: { x: 0.1, y: 0.1, w: 0.2, h: 0.2 } }),
      region('flat', { label: 'Flat', rect: { x: 0.1, y: 0.1, w: 0, h: 0.2 } }),
    ]
    const { images, skipped } = regionImages(regions, [], page)
    expect(images.map((i) => i.id)).toEqual(
      ['flat', 'left', 'right', 'low', 'p2'].filter((i) => i !== 'flat'),
    )
    expect(skipped).toEqual(['flat'])
    expect(images[0]!.filename).toBe('region-01-Left.png')
  })

  it('makes file names from any script and never an empty one', () => {
    expect(fileSlug('غشاء الخلية / cell')).toBe('غشاء-الخلية-cell')
    expect(fileSlug('???')).toBe('region')
    expect(regionFilename('a/b', 11)).toBe('region-12-a-b.png')
    expect(fileSlug('x'.repeat(100)).length).toBeLessThanOrEqual(40)
  })
})

describe('note links (ZNE-005)', () => {
  it('accepts database note numbers only', () => {
    expect(isNoteId('42')).toBe(true)
    for (const bad of ['', '0', '-1', '4.2', 'abc', '007', 42 as unknown as string])
      expect(isNoteId(bad)).toBe(false)
  })

  it('refuses a bad id and a twenty-first note, allows linking one already linked', () => {
    const full = region('a', {
      noteIds: Array.from({ length: MAX_NOTES_PER_REGION }, (_, i) => String(i + 1)),
    })
    expect(checkNoteLink(region('a'), 'x')).toBe('bad_note_id')
    expect(checkNoteLink(full, '999')).toBe('note_limit')
    expect(checkNoteLink(full, '1')).toBeNull()
    expect(checkNoteLink(region('a'), '5')).toBeNull()
  })

  it('finds the links a delete left behind', () => {
    expect(deadNoteIds(region('a', { noteIds: ['1', '2', '3'] }), new Set(['2']))).toEqual([
      '1',
      '3',
    ])
  })
})
