/**
 * Spec 16.76 UIC-001 gap 4: while a dialog is open the background is unreachable to assistive
 * technology, not only to the Tab key. The modal is not portaled, so the background is the siblings
 * along its ancestor chain; these tests pin that walk, the exact restore, and the two cases that
 * break in real overlays - a sibling that was already inert, and a nested overlay.
 */
import { describe, expect, it } from 'vitest'
import { inertBackground, type InertTarget } from '@/lib/overlay-inert'

function node(name: string) {
  const attributes = new Set<string>()
  const self: InertTarget & { name: string; parentElement: InertTarget | null; children: InertTarget[] } = {
    name,
    parentElement: null,
    children: [],
    hasAttribute: (n) => attributes.has(n),
    setAttribute: (n) => void attributes.add(n),
    removeAttribute: (n) => void attributes.delete(n),
  }
  return self
}

function parent(child: ReturnType<typeof node>, ...siblings: Array<ReturnType<typeof node>>) {
  const p = node('parent')
  for (const c of [child, ...siblings]) {
    c.parentElement = p
    p.children.push(c)
  }
  return p
}

describe('inertBackground', () => {
  it('inerts the siblings at every level and never the dialog chain', () => {
    const dialog = node('dialog')
    const aside = node('aside')
    const section = parent(dialog, aside)
    const body = node('body')
    section.parentElement = body
    const header = node('header')
    body.children.push(section, header)

    const restore = inertBackground(dialog, body)

    expect(aside.hasAttribute('inert')).toBe(true)
    expect(header.hasAttribute('inert')).toBe(true)
    expect(dialog.hasAttribute('inert')).toBe(false)
    expect(section.hasAttribute('inert')).toBe(false)
    restore()
    expect(aside.hasAttribute('inert')).toBe(false)
    expect(header.hasAttribute('inert')).toBe(false)
  })

  it('leaves a sibling that was already inert inert after closing', () => {
    const dialog = node('dialog')
    const already = node('already-inert')
    already.setAttribute('inert', '')
    const section = parent(dialog, already)
    const body = node('body')
    section.parentElement = body
    body.children.push(section)

    const restore = inertBackground(dialog, body)
    restore()

    expect(already.hasAttribute('inert')).toBe(true)
  })

  it('restores only what this overlay set, so a nested restore does not clear its parent', () => {
    const outerDialog = node('outer-dialog')
    const aside = node('aside')
    const outerSection = parent(outerDialog, aside)
    const body = node('body')
    outerSection.parentElement = body
    body.children.push(outerSection)

    const restoreOuter = inertBackground(outerDialog, body)
    const innerDialog = node('inner-dialog')
    const innerSection = parent(innerDialog)
    innerSection.parentElement = body
    body.children.push(innerSection)

    const restoreInner = inertBackground(innerDialog, body)
    expect(aside.hasAttribute('inert')).toBe(true)
    restoreInner()
    expect(aside.hasAttribute('inert')).toBe(true)
    restoreOuter()
    expect(aside.hasAttribute('inert')).toBe(false)
  })
})
