import { expect, it } from 'vitest'
import { linkMentionInRuns } from '../src/pages/mentions'

const target = { pageId: 'p1', title: 'Memory' }

it('splits a plain run around the mention and keeps the marks on both sides', () => {
  const runs = [{ t: 'Studied memory today', m: { b: true as const } }]
  const out = linkMentionInRuns(runs, 8, 'memory', target)
  expect(out?.map((r) => r.t)).toEqual(['Studied ', 'memory', ' today'])
  expect(out?.[0].m).toEqual({ b: true })
  expect(out?.[1].ref).toEqual({ kind: 'page', title: 'Memory', alias: 'memory' })
  expect(out?.[1].m).toBeUndefined()
})

it('adds no alias when the words are the title as written', () => {
  const out = linkMentionInRuns([{ t: 'Memory techniques' }], 0, 'Memory', target)
  expect(out?.[0].ref).toEqual({ kind: 'page', title: 'Memory' })
})

it('returns null when the text moved, or the span sits in code or a link', () => {
  expect(linkMentionInRuns([{ t: 'Studied memory' }], 3, 'memory', target)).toBeNull()
  expect(linkMentionInRuns([{ t: 'memory', m: { code: true } }], 0, 'memory', target)).toBeNull()
  expect(
    linkMentionInRuns([{ t: 'memory', ref: { kind: 'page', title: 'x' } }], 0, 'memory', target),
  ).toBeNull()
})
