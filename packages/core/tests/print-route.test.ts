/**
 * Which sheet a print URL asks for (PRINT-1).
 *
 * `/print` prints a deck and a page. Both are the same route, so the address decides, and this is the
 * one place that reads it: a URL that names a page must never draw the deck sheet, a URL written
 * before the page sheet existed must keep drawing the deck, and the href the switch builds must be
 * the href this parser reads back - otherwise the switch is a link that goes somewhere else.
 */
import { describe, expect, it } from 'vitest'
import {
  PRINT_ROUTE,
  PRINT_SHEET_DECK,
  PRINT_SHEET_KINDS,
  PRINT_SHEET_PAGE,
  PRINT_SHEET_PARAM,
  printRouteRequest,
  printSheetHref,
} from '../src/print-route'

/** The parameter that asks for the page sheet, spelled the way the module spells it. */
const ASK_PAGE = `?${PRINT_SHEET_PARAM}=${PRINT_SHEET_PAGE}`
const ASK_DECK = `?${PRINT_SHEET_PARAM}=${PRINT_SHEET_DECK}`

const request = (search: string) => printRouteRequest(search)

describe('which sheet an address asks for', () => {
  it('asks for the deck sheet with no parameters at all', () => {
    expect(request('').kind).toBe(PRINT_SHEET_DECK)
    expect(request('?').kind).toBe(PRINT_SHEET_DECK)
  })

  it('asks for the deck sheet for every deck parameter that existed before the page sheet', () => {
    expect(request('?deckId=7').kind).toBe(PRINT_SHEET_DECK)
    expect(request('?deckId=7&layout=duplex').kind).toBe(PRINT_SHEET_DECK)
    expect(request('?tags=biology,term&state=due').kind).toBe(PRINT_SHEET_DECK)
  })

  it('asks for the page sheet when a page is named', () => {
    expect(request('?pageId=p-1').kind).toBe(PRINT_SHEET_PAGE)
    expect(request('?pageId=p-1&workspaceId=w-1&subpages=1').kind).toBe(PRINT_SHEET_PAGE)
  })

  it('asks for the page sheet by name alone, for a page nobody has chosen yet', () => {
    expect(request(ASK_PAGE).kind).toBe(PRINT_SHEET_PAGE)
  })

  it('lets a named sheet win over the other sheet’s parameter', () => {
    expect(request(`${ASK_PAGE}&deckId=7`).kind).toBe(PRINT_SHEET_PAGE)
    expect(request(`${ASK_DECK}&pageId=p-1`).kind).toBe(PRINT_SHEET_DECK)
  })

  it('reads an empty page id as no page, so a stray parameter does not change the sheet', () => {
    expect(request('?pageId=').kind).toBe(PRINT_SHEET_DECK)
    expect(request('?pageId=%20%20').kind).toBe(PRINT_SHEET_DECK)
  })

  it('falls back to the page id when the sheet parameter names neither sheet', () => {
    expect(request(`?${PRINT_SHEET_PARAM}=cards`).kind).toBe(PRINT_SHEET_DECK)
    expect(request(`?${PRINT_SHEET_PARAM}=cards&pageId=p-1`).kind).toBe(PRINT_SHEET_PAGE)
  })

  it('accepts the query with or without its question mark, and as parameters', () => {
    expect(request('pageId=p-1').kind).toBe(PRINT_SHEET_PAGE)
    expect(printRouteRequest(new URLSearchParams('pageId=p-1')).kind).toBe(PRINT_SHEET_PAGE)
    expect(printRouteRequest(null).kind).toBe(PRINT_SHEET_DECK)
    expect(printRouteRequest(undefined).kind).toBe(PRINT_SHEET_DECK)
  })
})

describe('the parameters a print URL carries', () => {
  it('reads the deck’s own parameters', () => {
    expect(request('?deckId=7&tags=a,b&state=due&layout=duplex')).toMatchObject({
      deckId: '7',
      tags: 'a,b',
      state: 'due',
      layout: 'duplex',
    })
  })

  it('reads the page’s own parameters, including its workspace scope', () => {
    expect(request('?pageId=p-1&workspaceId=w-1&subpages=1')).toMatchObject({
      pageId: 'p-1',
      workspaceId: 'w-1',
      subpages: true,
    })
  })

  it('reads sub-pages only as the one value the page sheet accepts', () => {
    expect(request('?pageId=p-1&subpages=1').subpages).toBe(true)
    expect(request('?pageId=p-1&subpages=0').subpages).toBe(false)
    expect(request('?pageId=p-1&subpages=true').subpages).toBe(false)
    expect(request('?pageId=p-1').subpages).toBe(false)
  })

  it('trims what a link carried and keeps the inner text intact', () => {
    expect(request('?pageId=%20p-1%20').pageId).toBe('p-1')
    expect(request('?tags=%20a,b%20').tags).toBe('a,b')
  })

  it('leaves an absent parameter absent rather than empty', () => {
    const empty = request('')
    expect(empty.deckId).toBeNull()
    expect(empty.tags).toBeNull()
    expect(empty.state).toBeNull()
    expect(empty.layout).toBeNull()
    expect(empty.pageId).toBeNull()
    expect(empty.workspaceId).toBeNull()
  })
})

describe('the href that asks for one sheet', () => {
  const deck = request('?deckId=7&tags=a,b&state=due&layout=duplex')
  const page = request('?pageId=p-1&workspaceId=w-1&subpages=1')

  it('keeps the deck address a deck link has always had, without a sheet parameter', () => {
    expect(printSheetHref(PRINT_SHEET_DECK, deck)).toBe(
      '/print?deckId=7&tags=a%2Cb&state=due&layout=duplex',
    )
    expect(printSheetHref(PRINT_SHEET_DECK, request(''))).toBe(PRINT_ROUTE)
  })

  it('names the page sheet, so the switch reaches its picker with no page chosen', () => {
    expect(printSheetHref(PRINT_SHEET_PAGE, request(''))).toBe(
      `/print?${PRINT_SHEET_PARAM}=${PRINT_SHEET_PAGE}`,
    )
  })

  it('carries the page’s scope and its sub-pages choice', () => {
    expect(printSheetHref(PRINT_SHEET_PAGE, page)).toBe(
      `/print?${PRINT_SHEET_PARAM}=${PRINT_SHEET_PAGE}&pageId=p-1&workspaceId=w-1&subpages=1`,
    )
  })

  it('leaves out sub-pages when there is no page for them to join', () => {
    const orphan = { ...request('?subpages=1'), subpages: true }
    expect(printSheetHref(PRINT_SHEET_PAGE, orphan)).toBe(
      `/print?${PRINT_SHEET_PARAM}=${PRINT_SHEET_PAGE}`,
    )
  })

  it('never mixes one sheet’s parameters into the other’s address', () => {
    const both = request('?deckId=7&pageId=p-1&workspaceId=w-1')
    expect(printSheetHref(PRINT_SHEET_PAGE, both)).not.toContain('deckId')
    expect(printSheetHref(PRINT_SHEET_DECK, both)).not.toContain('pageId')
    expect(printSheetHref(PRINT_SHEET_DECK, both)).not.toContain('workspaceId')
  })

  it('reads back as the sheet it was built for, which is the whole point of one parser', () => {
    for (const kind of PRINT_SHEET_KINDS) {
      const href = printSheetHref(kind, kind === PRINT_SHEET_PAGE ? page : deck)
      expect(printRouteRequest(href).kind).toBe(kind)
    }
    expect(printRouteRequest(printSheetHref(PRINT_SHEET_PAGE, page))).toMatchObject({
      pageId: 'p-1',
      workspaceId: 'w-1',
      subpages: true,
    })
    expect(printRouteRequest(printSheetHref(PRINT_SHEET_DECK, deck))).toMatchObject({
      deckId: '7',
      tags: 'a,b',
      state: 'due',
      layout: 'duplex',
    })
  })

  it('escapes an id that carries a separator, so one parameter cannot become two', () => {
    const awkward = request('?pageId=' + encodeURIComponent('p&pageId=q'))
    expect(printSheetHref(PRINT_SHEET_PAGE, awkward)).toContain('pageId=p%26pageId%3Dq')
    expect(printRouteRequest(printSheetHref(PRINT_SHEET_PAGE, awkward)).pageId).toBe('p&pageId=q')
  })
})
