import { describe, expect, it } from 'vitest'
import {
  INPUT_KINDS,
  checkWidgetProps,
  defaultProps,
  getWidget,
  isInputEmpty,
  isInputKind,
  normalizeInput,
  parseLines,
  toggleEntry,
} from '../src/template-runtime'
import { addNode } from '../src/template-editor/commands'
import { addWidgetNear } from '../src/template-editor/tree'
import { createStarter } from '../src/template-editor'
import { applyPatch } from '../src/template-editor/patch'
import { validateTemplateDocument } from '../src/template-doc'
import { en } from '../src/i18n/catalogs/lanes/l11-template-builder'
import { ar } from '../src/i18n/catalogs/lanes/l11-template-builder.ar'

describe('input widget catalog (VTB-310.5)', () => {
  it('registers the five input widgets as learner input with valid defaults', () => {
    for (const k of INPUT_KINDS) {
      const w = getWidget(k)
      expect(w?.group).toBe('input')
      expect(w?.learnerInput).toBe(true)
      expect(w?.acceptsChildren).toBe(false)
      expect(checkWidgetProps(k, defaultProps(k))).toBeNull()
    }
    expect(isInputKind('heading')).toBe(false)
  })
  it('has an en and ar label, description and prop label for every input widget', () => {
    for (const k of INPUT_KINDS) {
      const w = getWidget(k)!
      for (const key of [
        w.labelKey,
        w.descKey!,
        ...Object.values(w.props).map((p) => p.labelKey),
      ]) {
        expect(en[key] ?? key in en, key).toBeTruthy()
        expect(ar[key] ?? key in ar, key).toBeTruthy()
      }
    }
  })
  it('rejects out of range limits and scales', () => {
    expect(checkWidgetProps('noteField', { maxLength: 10 })).toMatch(/^maxLength:/)
    expect(checkWidgetProps('confidenceRating', { max: 11 })).toMatch(/^max:/)
    expect(checkWidgetProps('confidenceRating', { max: 2 })).toMatch(/^max:/)
  })
  it('a newly added input widget starts as an input node, others stay locked', () => {
    const doc = createStarter('blank', 'Inputs')
    const root = doc.pages[0].root
    const addNote = addNode(doc, { parentId: root, kind: 'noteField' })
    const withNote = applyPatch(doc, addNote.patch).doc
    const addHeading = addNode(withNote, { parentId: root, kind: 'heading' })
    const next = applyPatch(withNote, addHeading.patch).doc
    expect(next.nodes[addNote.id].lock).toBe('input')
    expect(next.nodes[addHeading.id].lock).toBe('locked')
    const check = validateTemplateDocument(next)
    expect(check.ok ? [] : check.errors).toEqual([])
  })
})

describe('adding from the palette', () => {
  it('addWidgetNear marks an input widget as an input node and others as locked', () => {
    const doc = createStarter('blank', 'Palette')
    const a = addWidgetNear(doc, null, 'checklist')
    const withList = applyPatch(doc, a.patch).doc
    const b = addWidgetNear(withList, null, 'text')
    const next = applyPatch(withList, b.patch).doc
    expect(next.nodes[a.id].lock).toBe('input')
    expect(next.nodes[b.id].lock).toBe('locked')
  })
})

describe('input values', () => {
  it('parses lines: trimmed, unique, capped', () => {
    expect(parseLines(' a \n\nb\na\n c')).toEqual(['a', 'b', 'c'])
    expect(parseLines(Array.from({ length: 40 }, (_, i) => `x${i}`).join('\n'))).toHaveLength(20)
  })
  it('clips text to the current limit and refuses the wrong shape', () => {
    expect(normalizeInput('noteField', { maxLength: 50 }, 'x'.repeat(80))).toHaveLength(50)
    expect(normalizeInput('reflectionPrompt', {}, 7)).toBeUndefined()
  })
  it('keeps only checklist items and options that still exist', () => {
    const props = { items: 'one\ntwo' }
    expect(normalizeInput('checklist', props, ['two', 'gone'])).toEqual(['two'])
    expect(normalizeInput('checklist', props, 'two')).toBeUndefined()
    const c = { options: 'a\nb\nc', multiple: false }
    expect(normalizeInput('choice', c, ['b', 'c'])).toEqual(['b'])
    expect(normalizeInput('choice', { ...c, multiple: true }, ['c', 'a'])).toEqual(['a', 'c'])
    expect(normalizeInput('choice', c, 'z')).toEqual([])
  })
  it('a rating is a whole number from 1 to the scale', () => {
    expect(normalizeInput('confidenceRating', { max: 5 }, 4)).toBe(4)
    expect(normalizeInput('confidenceRating', { max: 5 }, 6)).toBeUndefined()
    expect(normalizeInput('confidenceRating', { max: 5 }, 0)).toBeUndefined()
    expect(normalizeInput('confidenceRating', { max: 5 }, 2.5)).toBeUndefined()
    expect(normalizeInput('confidenceRating', { max: 5 }, '3')).toBeUndefined()
  })
  it('treats blank text and empty lists as empty, never zero', () => {
    expect(isInputEmpty(undefined)).toBe(true)
    expect(isInputEmpty('  ')).toBe(true)
    expect(isInputEmpty([])).toBe(true)
    expect(isInputEmpty('a')).toBe(false)
    expect(isInputEmpty(['a'])).toBe(false)
    expect(isInputEmpty(1)).toBe(false)
  })
  it('toggles single and multiple selections', () => {
    expect(toggleEntry(undefined, 'a', false)).toEqual(['a'])
    expect(toggleEntry(['a'], 'b', false)).toEqual(['b'])
    expect(toggleEntry(['b'], 'b', false)).toEqual([])
    expect(toggleEntry(['a'], 'b', true)).toEqual(['a', 'b'])
    expect(toggleEntry(['a', 'b'], 'a', true)).toEqual(['b'])
  })
})
