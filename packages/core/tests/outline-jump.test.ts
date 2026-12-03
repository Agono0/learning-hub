import { describe, expect, it } from 'vitest'
import { buildOutline } from '../src/outline/build'
import { announceJump, jumpButtons, jumpKey, jumpSection } from '../src/outline/jump'
import { PDF_ITEMS } from '../src/outline/fixtures'

const built = buildOutline({ kind: 'pdf', items: PDF_ITEMS })
if (built.kind !== 'outline') throw new Error('outline')
const entries = built.entries
const first = entries[0]
const second = entries[1]
if (first === undefined || second === undefined) throw new Error('fixtures')

describe('previous and next section (OTL-007)', () => {
  it('jumps to the next and previous heading, and reports the ends as states', () => {
    const next = jumpSection(entries, first.id, 'next')
    expect(next).toMatchObject({ kind: 'jumped', id: second.id, title: second.title })
    const back = jumpSection(entries, second.id, 'prev')
    expect(back).toMatchObject({ kind: 'jumped', id: first.id })
    expect(jumpSection(entries, first.id, 'prev')).toEqual({ kind: 'edge', edge: 'start' })
    const last = entries[entries.length - 1]
    expect(jumpSection(entries, last?.id ?? '', 'next')).toEqual({ kind: 'edge', edge: 'end' })
  })

  it('with nothing current, next starts at the first heading', () => {
    expect(jumpSection(entries, null, 'next')).toMatchObject({ kind: 'jumped', id: first.id })
    expect(jumpSection(entries, null, 'prev')).toEqual({ kind: 'edge', edge: 'start' })
    expect(jumpSection([], null, 'next')).toEqual({ kind: 'edge', edge: 'end' })
  })

  it('reads Alt with the arrows', () => {
    expect(jumpKey({ altKey: true, key: 'ArrowLeft' })).toBe('prev')
    expect(jumpKey({ altKey: true, key: 'ArrowRight' })).toBe('next')
    expect(jumpKey({ altKey: false, key: 'ArrowRight' })).toBeNull()
    expect(jumpKey({ altKey: true, key: 'a' })).toBeNull()
  })

  it('announces the move, including the ends', () => {
    expect(announceJump({ kind: 'jumped', id: first.id, title: first.title, index: 0 })).toEqual({
      key: 'l6.outline.jumped',
      title: first.title,
    })
    expect(announceJump({ kind: 'edge', edge: 'start' })).toEqual({ key: 'l6.outline.atStart' })
    expect(announceJump({ kind: 'edge', edge: 'end' })).toEqual({ key: 'l6.outline.atEnd' })
  })

  it('shows a mobile button only when it would do something', () => {
    expect(jumpButtons(entries, first.id)).toEqual({ prev: false, next: true })
    expect(jumpButtons(entries, entries[entries.length - 1]?.id ?? '')).toEqual({
      prev: true,
      next: false,
    })
    expect(jumpButtons([], null)).toEqual({ prev: false, next: false })
  })
})
