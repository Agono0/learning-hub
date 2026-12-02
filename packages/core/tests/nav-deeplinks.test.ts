import { describe, expect, it } from 'vitest'
import { buildDeepLink, noticeFor, parseDeepLink, previewLabelKey } from '../src/nav/deeplinks'

describe('deep links', () => {
  it('builds and parses each kind with the id only', () => {
    expect(buildDeepLink({ kind: 'course', id: '7' })).toBe('/courses/course?id=7')
    expect(buildDeepLink({ kind: 'lesson', id: '12' })).toBe('/courses/lesson?id=12')
    expect(buildDeepLink({ kind: 'bank', id: '3' })).toBe('/courses/bank?id=3')
    expect(buildDeepLink({ kind: 'page', id: '01HZX' })).toBe('/p?pageId=01HZX')
    for (const l of [
      { kind: 'course', id: '7' },
      { kind: 'page', id: '01HZX', pane: 'comments' },
    ] as const)
      expect(parseDeepLink(buildDeepLink(l) as string)).toEqual(l)
  })
  it('keeps a known pane and drops an unknown one', () => {
    expect(buildDeepLink({ kind: 'course', id: '7', pane: 'members' })).toBe(
      '/courses/course?id=7&pane=members',
    )
    expect(buildDeepLink({ kind: 'course', id: '7', pane: 'secrets' })).toBe('/courses/course?id=7')
    expect(parseDeepLink('/courses/course?id=7&pane=secrets')).toEqual({ kind: 'course', id: '7' })
    expect(buildDeepLink({ kind: 'bank', id: '3', pane: 'outline' })).toBe('/courses/bank?id=3')
  })
  it('refuses ids that are not ids, so a title cannot ride in a link', () => {
    expect(buildDeepLink({ kind: 'course', id: 'Biology 101' })).toBeNull()
    expect(buildDeepLink({ kind: 'course', id: '' })).toBeNull()
    expect(buildDeepLink({ kind: 'course', id: 'a'.repeat(65) })).toBeNull()
    expect(parseDeepLink('/courses/course?id=Biology%20101')).toBeNull()
  })
  it('does not parse other routes or off-site targets', () => {
    expect(parseDeepLink('/review?id=3')).toBeNull()
    expect(parseDeepLink('//evil.example/courses/course?id=3')).toBeNull()
    expect(parseDeepLink('https://evil.example/courses/course?id=3')).toBeNull()
    expect(parseDeepLink('/courses/course')).toBeNull()
  })
  it('a missing item offers search; a denied one does not say the item is missing', () => {
    expect(noticeFor('missing')).toEqual({
      outcome: 'not-found',
      messageKey: 'nav.link.notFound',
      offerSearch: true,
    })
    const denied = noticeFor('denied')
    expect(denied.messageKey).toBe('nav.link.noAccess')
    expect(denied.offerSearch).toBe(false)
    expect(noticeFor('found').outcome).toBe('open')
  })
  it('previews name the kind of item, never a title', () => {
    expect(previewLabelKey('lesson')).toBe('nav.link.kind.lesson')
  })
})
