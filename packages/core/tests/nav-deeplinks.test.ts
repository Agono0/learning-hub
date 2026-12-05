import { describe, expect, it } from 'vitest'
import { buildItemLink, noticeFor, parseItemLink, previewLabelKey } from '../src/nav/deeplinks'

describe('deep links', () => {
  it('builds and parses each kind with the id only', () => {
    expect(buildItemLink({ kind: 'course', id: '7' })).toBe('/courses/course?id=7')
    expect(buildItemLink({ kind: 'lesson', id: '12' })).toBe('/courses/lesson?id=12')
    expect(buildItemLink({ kind: 'bank', id: '3' })).toBe('/courses/bank?id=3')
    expect(buildItemLink({ kind: 'page', id: '01HZX' })).toBe('/p?pageId=01HZX')
    for (const l of [
      { kind: 'course', id: '7' },
      { kind: 'page', id: '01HZX', pane: 'comments' },
    ] as const)
      expect(parseItemLink(buildItemLink(l) as string)).toEqual(l)
  })
  it('keeps a known pane and drops an unknown one', () => {
    expect(buildItemLink({ kind: 'course', id: '7', pane: 'members' })).toBe(
      '/courses/course?id=7&pane=members',
    )
    expect(buildItemLink({ kind: 'course', id: '7', pane: 'secrets' })).toBe('/courses/course?id=7')
    expect(parseItemLink('/courses/course?id=7&pane=secrets')).toEqual({ kind: 'course', id: '7' })
    expect(buildItemLink({ kind: 'bank', id: '3', pane: 'outline' })).toBe('/courses/bank?id=3')
  })
  it('refuses ids that are not ids, so a title cannot ride in a link', () => {
    expect(buildItemLink({ kind: 'course', id: 'Biology 101' })).toBeNull()
    expect(buildItemLink({ kind: 'course', id: '' })).toBeNull()
    expect(buildItemLink({ kind: 'course', id: 'a'.repeat(65) })).toBeNull()
    expect(parseItemLink('/courses/course?id=Biology%20101')).toBeNull()
  })
  it('does not parse other routes or off-site targets', () => {
    expect(parseItemLink('/review?id=3')).toBeNull()
    expect(parseItemLink('//evil.example/courses/course?id=3')).toBeNull()
    expect(parseItemLink('https://evil.example/courses/course?id=3')).toBeNull()
    expect(parseItemLink('/courses/course')).toBeNull()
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
