/**
 * Which routes draw without the app shell (DEF-2, PRK-001 rule 1).
 *
 * The rule decides whether a screen gets the sidebar, the rail, the phone bar and the skip link
 * around it. Two things have to be true for it to be worth reading from one place: a print address
 * matches whatever it carries in its query, because that is how a print link is written and shared,
 * and every other route keeps its frame, because a rule that answered `true` too widely would take
 * the navigation off every screen in the app.
 */
import { describe, expect, it } from 'vitest'
import { SHELL_FREE_ROUTES, isShellFreeRoute, routePath } from '../src/print-route'

describe('the routes that draw without the app shell', () => {
  it('names the document routes and nothing else', () => {
    expect(SHELL_FREE_ROUTES).toEqual(['/print', '/courses/course/syllabus'])
  })

  it('matches the printable syllabus with the course and language it was asked for', () => {
    expect(isShellFreeRoute('/courses/course/syllabus')).toBe(true)
    expect(isShellFreeRoute('/courses/course/syllabus?id=7&lang=ar')).toBe(true)
    expect(isShellFreeRoute('/courses/course/syllabus/')).toBe(true)
  })

  it('matches the print route with the sheet it was asked for', () => {
    expect(isShellFreeRoute('/print')).toBe(true)
    expect(isShellFreeRoute('/print?deckId=7')).toBe(true)
    expect(isShellFreeRoute('/print?sheet=page&pageId=abc&workspaceId=w1')).toBe(true)
    expect(isShellFreeRoute('/print#top')).toBe(true)
  })

  it('matches a print route written with a trailing slash, because people share both', () => {
    expect(isShellFreeRoute('/print/')).toBe(true)
    expect(isShellFreeRoute('/print/?deckId=7')).toBe(true)
  })

  it('keeps a sub-page of the document shell-free instead of framing it one level down', () => {
    expect(isShellFreeRoute('/print/deck/7')).toBe(true)
  })

  it('leaves every other route its frame', () => {
    for (const path of [
      '/',
      '/decks',
      '/printouts',
      '/pages/print',
      '/courses/course',
      '/courses/certificate',
      '/settings',
      '/p/page-1',
      '/inbox',
    ]) {
      expect(isShellFreeRoute(path), path).toBe(false)
    }
  })

  it('answers false for a route it was not given', () => {
    expect(isShellFreeRoute(null)).toBe(false)
    expect(isShellFreeRoute(undefined)).toBe(false)
    expect(isShellFreeRoute('')).toBe(false)
  })

  it('reads a path without its query, its fragment or its trailing slash', () => {
    expect(routePath('/print?deckId=7')).toBe('/print')
    expect(routePath('/print#top')).toBe('/print')
    expect(routePath('/print/')).toBe('/print')
    expect(routePath('/print///')).toBe('/print')
    expect(routePath('/')).toBe('/')
    expect(routePath('')).toBe('')
  })
})
