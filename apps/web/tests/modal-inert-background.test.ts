/**
 * Spec 16.76 UIC-001 gap 4: while a dialog is open the background is unreachable to assistive
 * technology, not only to the Tab key. The modal is not portaled, so the background is the siblings
 * along its ancestor chain; these tests pin that walk, the exact restore, and the two cases that
 * break in real overlays - a sibling that was already inert, and two overlays open at once.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { inertBackground, type InertTarget } from '@/lib/overlay-inert'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function node(name: string) {
  const attributes = new Set<string>()
  const self: InertTarget & {
    name: string
    parentElement: InertTarget | null
    children: InertTarget[]
  } = {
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

function state(nodes: Array<ReturnType<typeof node>>) {
  return nodes.map((n) => `${n.name}:${n.hasAttribute('inert') ? 'inert' : 'live'}`).join(' ')
}

const modalSource = readFileSync(join(WEB, 'src/ui/Modal.tsx'), 'utf8')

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

  // Two modals are DOM siblings here, not nested, so opening the second marks the first inert:
  // the inner one wins. The regression is the restore - closing one must leave the other's set
  // exactly as it was.
  it('leaves the outer set untouched when a second overlay opens and closes', () => {
    const content = node('content')
    const outerDialog = node('outer-dialog')
    const innerDialog = node('inner-dialog')
    const section = parent(content, outerDialog, innerDialog)
    const body = node('body')
    section.parentElement = body
    const header = node('header')
    body.children.push(section, header)
    const all = [content, outerDialog, innerDialog, section, header]

    const restoreOuter = inertBackground(outerDialog, body)
    const afterOuterOpened = state(all)
    expect(afterOuterOpened).toBe(
      'content:inert outer-dialog:live inner-dialog:inert parent:live header:inert',
    )

    const restoreInner = inertBackground(innerDialog, body)
    expect(state(all)).toBe(
      'content:inert outer-dialog:inert inner-dialog:inert parent:live header:inert',
    )
    restoreInner()

    expect(state(all)).toBe(afterOuterOpened)
    // The outer dialog is reachable again, which is the point of restoring at all.
    expect(outerDialog.hasAttribute('inert')).toBe(false)
    restoreOuter()
    expect(state(all)).toBe(
      'content:live outer-dialog:live inner-dialog:live parent:live header:live',
    )
  })

  it('keeps what the inner overlay still needs when the outer closes first', () => {
    const content = node('content')
    const outerDialog = node('outer-dialog')
    const innerDialog = node('inner-dialog')
    const section = parent(content, outerDialog, innerDialog)
    const body = node('body')
    section.parentElement = body
    const header = node('header')
    body.children.push(section, header)
    const all = [content, outerDialog, innerDialog, section, header]

    const restoreOuter = inertBackground(outerDialog, body)
    const restoreInner = inertBackground(innerDialog, body)
    restoreOuter()

    // Out of order. The shared background is still the inner overlay's, so it stays inert, and the
    // inertness the inner put on the outer dialog is still needed too. The inner dialog itself goes
    // live again, which is right: the outer's restore released what the outer had put on it, and the
    // inner one is the dialog on top.
    expect(state(all)).toBe(
      'content:inert outer-dialog:inert inner-dialog:live parent:live header:inert',
    )
    restoreInner()
    expect(state(all)).toBe(
      'content:live outer-dialog:live inner-dialog:live parent:live header:live',
    )
  })

  // React can detach a node between the open and the close: a conditional branch unmounts, a list
  // re-orders, a portal host moves. The record is keyed by the element itself, not by its position,
  // so the restore still clears the flag on a node that has been taken out and put back. A node that
  // kept `inert` while detached would come back as a stuck piece of the page.
  it('clears a sibling that was detached while the overlay was open', () => {
    const dialog = node('dialog')
    const aside = node('aside')
    const section = parent(dialog, aside)
    const body = node('body')
    section.parentElement = body
    body.children.push(section)

    const restore = inertBackground(dialog, body)
    expect(aside.hasAttribute('inert')).toBe(true)

    section.children = section.children.filter((c) => c !== aside)
    aside.parentElement = null
    restore()

    expect(aside.hasAttribute('inert')).toBe(false)
    // The element is still the same object, so putting it back shows a live node rather than a stuck one.
    section.children.push(aside)
    aside.parentElement = section
    expect(aside.hasAttribute('inert')).toBe(false)
  })

  it('keeps a detached sibling inert until the last overlay holding it restores', () => {
    const content = node('content')
    const outerDialog = node('outer-dialog')
    const innerDialog = node('inner-dialog')
    const section = parent(content, outerDialog, innerDialog)
    const body = node('body')
    section.parentElement = body
    body.children.push(section)

    const restoreOuter = inertBackground(outerDialog, body)
    const restoreInner = inertBackground(innerDialog, body)
    section.children = section.children.filter((c) => c !== content)
    content.parentElement = null

    restoreOuter()
    expect(content.hasAttribute('inert')).toBe(true)
    restoreInner()
    expect(content.hasAttribute('inert')).toBe(false)
  })

  // The eight cases above prove the helper. This one is about the wiring: without it the suite stays
  // green if Modal stops calling the helper or calls it with the wrong root. A mounted test cannot
  // run here (see the PR body: apps/web runs vitest with environment 'node' and no DOM library is
  // installed, so useEffect never runs and nothing is in a document to walk), so this reads the
  // component: it holds a ref on the overlay root, hands that ref's node to inertBackground, and
  // returns its restore.
  it('is called by Modal with the overlay root, not only exported for callers', () => {
    expect(modalSource).toContain('import { inertBackground, type InertTarget } from')
    expect(modalSource).toContain('const rootRef = useRef<HTMLDivElement | null>(null)')
    expect(modalSource).toContain('ref={rootRef}')
    expect(modalSource).toContain('const node = rootRef.current')
    expect(modalSource).toContain('inertBackground(node as unknown as InertTarget, body)')
    // The effect is gated on the open state and returns the restore, which is what React runs on
    // close or unmount.
    expect(modalSource).toContain('return inertBackground(')
  })

  // A restore can run twice (StrictMode, a keyed remount, a cleanup that runs again). The second
  // call must not decrement another open overlay's hold on the same element.
  it('does not release a second time when its restore is called twice', () => {
    const content = node('content')
    const outerDialog = node('outer-dialog')
    const innerDialog = node('inner-dialog')
    const section = parent(content, outerDialog, innerDialog)
    const body = node('body')
    section.parentElement = body
    body.children.push(section)

    const restoreOuter = inertBackground(outerDialog, body)
    const restoreInner = inertBackground(innerDialog, body)
    restoreOuter()
    restoreOuter()

    // The inner overlay still needs the shared background inert.
    expect(content.hasAttribute('inert')).toBe(true)
    restoreInner()
    expect(content.hasAttribute('inert')).toBe(false)
    expect(outerDialog.hasAttribute('inert')).toBe(false)
    expect(innerDialog.hasAttribute('inert')).toBe(false)
  })
})
