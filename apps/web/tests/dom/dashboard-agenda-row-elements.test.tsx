/**
 * The agenda row keeps its title and its detail in two separate elements, with no character
 * standing between them (#3433).
 *
 * What this can see: element boundaries, text nodes and document order. What it cannot see:
 * bidi reordering - happy-dom has no bidi algorithm - so nothing here asserts that the
 * reordering is gone. It asserts the markup no longer puts a neutral separator between the two
 * sentences for the algorithm to move.
 */
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import type { AgendaItem } from '@learning-hub/core/agenda'
import type { DashboardData } from '@/server/handlers/dashboard/route'
import { BUILT_IN_WIDGETS } from '@/components/dashboard/widgets'

afterEach(cleanup)

/** The agenda widget as the dashboard installs it. */
const Agenda = BUILT_IN_WIDGETS.find((w) => w.id === 'agenda')!.component

/** One row carrying both parts, the shape #3433 was filed about. */
const ROW = {
  kind: 'review',
  priority: 0,
  title: 'About 6 minutes at your pace',
  detail: '18 cards are ready',
  href: '/review',
} as unknown as AgendaItem

const DATA = { agenda: [ROW] } as unknown as DashboardData

/** Every text node under `root`, in document order. 4 is NodeFilter.SHOW_TEXT. */
function textNodes(root: HTMLElement): Text[] {
  const walker = document.createTreeWalker(root, 4)
  const found: Text[] = []
  while (walker.nextNode()) found.push(walker.currentNode as Text)
  return found
}

/** The element that renders exactly `text`, so the assertions do not name a class or a tag. */
function elementRendering(root: HTMLElement, text: string): HTMLElement {
  const node = textNodes(root).find((n) => n.data.trim() === text)
  if (!node || !node.parentElement) throw new Error(`nothing renders "${text}"`)
  return node.parentElement
}

function renderRow() {
  const { container } = render(
    <div dir="rtl">
      <Agenda data={DATA} />
    </div>,
  )
  const row = container.querySelector('ol li') as HTMLElement | null
  if (!row) throw new Error('the agenda widget rendered no row')
  return { row }
}

describe('the agenda row keeps its two sentences in separate elements', () => {
  it('renders the row under dir="rtl"', () => {
    const { row } = renderRow()
    expect(row.closest('[dir="rtl"]')).not.toBeNull()
  })

  it('puts the title and the detail in two elements, neither inside the other', () => {
    const { row } = renderRow()
    const title = elementRendering(row, ROW.title)
    const detail = elementRendering(row, ROW.detail)
    expect(title).not.toBe(detail)
    expect(title.contains(detail)).toBe(false)
    expect(detail.contains(title)).toBe(false)
    expect(title.textContent).toBe(ROW.title)
    expect(detail.textContent).toBe(ROW.detail)
  })

  it('renders the title before the detail', () => {
    const { row } = renderRow()
    const order = elementRendering(row, ROW.title).compareDocumentPosition(
      elementRendering(row, ROW.detail),
    )
    expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('leaves nothing between them but whitespace', () => {
    const { row } = renderRow()
    const nodes = textNodes(row)
    const titleAt = nodes.findIndex((n) => n.data.includes(ROW.title))
    const detailAt = nodes.findIndex((n) => n.data.includes(ROW.detail))
    expect(titleAt).toBeGreaterThanOrEqual(0)
    expect(detailAt).toBeGreaterThan(titleAt)
    const between = nodes
      .slice(titleAt + 1, detailAt)
      .map((n) => n.data)
      .join('')
    expect(between.trim()).toBe('')
    expect(between).not.toContain('·')
  })
})
