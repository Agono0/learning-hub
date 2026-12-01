import { describe, expect, it } from 'vitest'
import {
  LAYOUT_TEMPLATES,
  findTemplate,
  isShippedLayout,
  nextLayoutId,
  packTiles,
  parseLayoutDoc,
  templateDoc,
  DASHBOARD_LAYOUT_ID,
} from '@learning-hub/core/layout-engine'

function overlaps(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

describe('layout templates (DSG-008)', () => {
  it('ships the six starter layouts from the spec', () => {
    expect(LAYOUT_TEMPLATES.map((t) => t.id)).toEqual([
      'minimal',
      'focus',
      'exam-prep',
      'reading',
      'gamer',
      'planner',
    ])
    expect(findTemplate('focus')?.name).toBe('Focus')
    expect(findTemplate('nope')).toBeNull()
  })

  it('packs tiles left to right and wraps when a row fills', () => {
    const packed = packTiles([
      { widget: 'a', span: 6 },
      { widget: 'b', span: 6 },
      { widget: 'c', span: 12 },
      { widget: 'd', span: 6 },
    ])
    expect(packed.map((p) => [p.box.x, p.box.y, p.box.w])).toEqual([
      [0, 0, 6],
      [6, 0, 6],
      [0, 8, 12],
      [0, 16, 6],
    ])
  })

  for (const template of LAYOUT_TEMPLATES) {
    it(`builds a valid, non-overlapping document for ${template.id}`, () => {
      const doc = templateDoc(template.id)
      const parsed = parseLayoutDoc(doc)
      expect(parsed.ok).toBe(true)
      expect(doc.surface).toBe('dashboard')
      expect(doc.items.length).toBe(template.tiles.length)
      expect(doc.items.map((p) => p.widget)).toEqual(template.tiles.map((t) => t.widget))
      for (const placement of doc.items) {
        const lg = placement.pos.lg!
        expect(lg.x).toBeGreaterThanOrEqual(0)
        expect(lg.x + lg.w).toBeLessThanOrEqual(12)
      }
      const boxes = doc.items.map((p) => p.pos.lg!)
      for (let i = 0; i < boxes.length; i += 1) {
        for (let j = i + 1; j < boxes.length; j += 1) {
          expect(overlaps(boxes[i]!, boxes[j]!)).toBe(false)
        }
      }
    })

    it(`stacks ${template.id} full width on a phone`, () => {
      const doc = templateDoc(template.id)
      const sm = doc.items.map((p) => p.pos.sm!)
      expect(sm.every((box) => box.x === 0 && box.w === 12)).toBe(true)
      for (let i = 1; i < sm.length; i += 1) {
        expect(sm[i]!.y).toBe(sm[i - 1]!.y + sm[i - 1]!.h)
      }
    })
  }

  it('accepts an id and a localized name, and never claims the shipped dashboard id', () => {
    const doc = templateDoc('focus', { id: 'dash-focus-2', name: 'تركيز' })
    expect(doc.id).toBe('dash-focus-2')
    expect(doc.name).toBe('تركيز')
    expect(isShippedLayout(doc)).toBe(false)
    expect(isShippedLayout(templateDoc('focus', { id: DASHBOARD_LAYOUT_ID }))).toBe(true)
  })

  it('rejects an unknown template instead of inventing one', () => {
    expect(() => templateDoc('mystery')).toThrow(/Unknown layout template/)
  })

  it('mints a unique layout id from a base name', () => {
    expect(nextLayoutId('Exam prep', [])).toBe('exam-prep')
    expect(nextLayoutId('Exam prep', ['exam-prep'])).toBe('exam-prep-2')
    expect(nextLayoutId('Exam prep', ['exam-prep', 'exam-prep-2'])).toBe('exam-prep-3')
    expect(nextLayoutId('***', [])).toBe('layout')
    expect(nextLayoutId('داشبورد', [])).toBe('layout')
  })
})
