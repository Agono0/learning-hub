import { describe, expect, it } from 'vitest'
import {
  addLinkRow,
  addressState,
  isWebAddress,
  linkHref,
  linkListView,
  listLines,
  newLinkList,
  rowLabel,
  rowNotice,
  updateLinkRow,
} from '../src/blocks/link-list'

describe('a block that holds a list of links (DSG-14000)', () => {
  it('starts with one empty row, never ten', () => {
    const rows = newLinkList()
    expect(rows).toHaveLength(1)
    expect(rows[0]).toEqual({ name: '', address: '' })
  })

  it('keeps a name and an address per row and never reorders the rows', () => {
    let rows = newLinkList()
    rows = updateLinkRow(rows, 0, { name: 'Docs', address: 'https://example.com/docs' })
    rows = addLinkRow(rows)
    rows = updateLinkRow(rows, 1, { name: 'Home', address: 'https://example.com' })
    expect(rows.map((row) => row.name)).toEqual(['Docs', 'Home'])
    expect(rows[0].address).toBe('https://example.com/docs')
  })

  it('shows the address when the person wrote no name', () => {
    expect(rowLabel({ name: '', address: 'https://example.com' })).toBe('https://example.com')
    expect(rowLabel({ name: 'Docs', address: 'https://example.com' })).toBe('Docs')
  })

  it('never asks a service what a page is called', () => {
    const view = linkListView([{ name: '', address: 'https://example.com' }])
    expect(view.preview).toBeNull()
    expect(view.checks).toBe(false)
    expect(view.counted).toBe(false)
    expect(view.notice).toBeNull()
  })
})

describe('a link the person presses (DSG-14001)', () => {
  it('opens only a web address and keeps anything else as text', () => {
    expect(linkHref('https://example.com')).toBe('https://example.com')
    expect(linkHref('http://example.com/a')).toBe('http://example.com/a')
    expect(linkHref('example.com')).toBeNull()
    expect(linkHref('javascript:alert(1)')).toBeNull()
    expect(linkHref('mailto:a@example.com')).toBeNull()
  })
})

describe('a link whose address is wrong (DSG-14002)', () => {
  it('keeps the address exactly as typed and never guesses one', () => {
    expect(addressState({ name: '', address: 'example.com' })).toBe('incomplete')
    expect(isWebAddress('example.com')).toBe(false)
  })

  it('shows one short line only after the person leaves a row with a bad address', () => {
    const bad = { name: 'Docs', address: 'example.com' }
    expect(rowNotice(bad)).toBeNull()
    expect(rowNotice({ ...bad, touched: true })).toBe('designer.links.incomplete')
    expect(rowNotice({ name: 'Docs', address: 'https://example.com', touched: true })).toBeNull()
  })

  it('keeps a row untouched while the person is still typing', () => {
    expect(addressState({ name: '', address: '' })).toBe('untouched')
    expect(rowNotice({ name: '', address: '', touched: true })).toBeNull()
  })
})

describe('a list of links printed or copied (DSG-14003)', () => {
  it('keeps each name with its address, and the address alone when there is no name', () => {
    expect(
      listLines([
        { name: 'Docs', address: 'https://example.com/docs' },
        { name: '', address: 'https://example.com' },
        { name: '', address: '' },
      ]),
    ).toEqual(['Docs https://example.com/docs', 'https://example.com'])
  })

  it('never adds a link the person did not type', () => {
    expect(listLines(newLinkList())).toEqual([])
  })
})
