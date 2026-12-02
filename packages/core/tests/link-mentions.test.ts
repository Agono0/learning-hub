/**
 * Link it action for unlinked mentions (spec 05.17, KNW-311).
 */
import { describe, expect, it } from 'vitest'
import {
  applyMentionLinkEdits,
  ignoreReason,
  ignoreRuleFor,
  linkAllConfirmations,
  planMentionLinks,
  remainingMentions,
} from '../src/links/link-mentions'
import type { MentionLinkRequest } from '../src/links/link-mentions'
import type { MentionFinding } from '../src/links/unlinked-scan'
import { toPlainText } from '../src/blocks/text'
import type { Runs } from '../src/blocks/text'

const text = 'We met Ahmed about the roadmap.'
const index = text.indexOf('Ahmed')
const finding = (over: Partial<MentionFinding> = {}): MentionFinding => ({
  sourcePageId: 'src',
  blockId: 'b1',
  index,
  match: 'Ahmed',
  candidates: [{ pageId: 'tgt', title: 'Ahmed Mohamed' }],
  ...over,
})

const blocks = (runs: Runs): Map<string, Runs> => new Map([['b1', runs]])
const hrefFor = (id: string) => `/p/${id}`
const canEdit = () => true

describe('planMentionLinks', () => {
  it('links the mention and keeps the typed text as the alias', () => {
    const plan = planMentionLinks({
      requests: [{ finding: finding(), targetPageId: 'tgt' }],
      blocks: blocks([{ t: text }]),
      canEdit,
      hrefFor,
      titleFor: () => 'Ahmed Mohamed',
    })
    expect(plan.edits).toEqual([
      { blockId: 'b1', from: index, to: index + 5, href: '/p/tgt', alias: 'Ahmed' },
    ])
    expect(plan.counts).toEqual({ linked: 1, skipped: 0, ignored: 0 })
  })

  it('keeps no alias when the typed text is the title', () => {
    const plan = planMentionLinks({
      requests: [{ finding: finding({ match: 'Ahmed' }), targetPageId: 'tgt' }],
      blocks: blocks([{ t: text }]),
      canEdit,
      hrefFor,
      titleFor: () => 'Ahmed',
    })
    expect(plan.edits[0].alias).toBeNull()
  })

  it('skips a page the actor cannot edit', () => {
    const plan = planMentionLinks({
      requests: [{ finding: finding(), targetPageId: 'tgt' }],
      blocks: blocks([{ t: text }]),
      canEdit: () => false,
      hrefFor,
    })
    expect(plan.edits).toEqual([])
    expect(plan.skipped.map((s) => s.reason)).toEqual(['no-rights'])
  })

  it('skips a mention that moved since the scan', () => {
    const moved = 'Now we met Ahmed about the roadmap.'
    const plan = planMentionLinks({
      requests: [{ finding: finding(), targetPageId: 'tgt' }],
      blocks: blocks([{ t: moved }]),
      canEdit,
      hrefFor,
    })
    expect(plan.skipped.map((s) => s.reason)).toEqual(['moved'])
  })

  it('skips a mention that already sits inside a link', () => {
    const runs: Runs = [
      { t: 'We met ' },
      { t: 'Ahmed', m: { href: '/p/other' } },
      { t: ' about the roadmap.' },
    ]
    const plan = planMentionLinks({
      requests: [{ finding: finding(), targetPageId: 'tgt' }],
      blocks: blocks(runs),
      canEdit,
      hrefFor,
    })
    expect(plan.skipped.map((s) => s.reason)).toEqual(['already-linked'])
  })

  it('refuses a target the scan never offered for the match', () => {
    const plan = planMentionLinks({
      requests: [{ finding: finding(), targetPageId: 'someone-else' }],
      blocks: blocks([{ t: text }]),
      canEdit,
      hrefFor,
    })
    expect(plan.skipped.map((s) => s.reason)).toEqual(['not-a-candidate'])
  })

  it('leaves an ignored match out and counts it apart from skipped', () => {
    const ignores = [ignoreRuleFor(finding(), 'tgt', 'match')]
    const plan = planMentionLinks({
      requests: [{ finding: finding(), targetPageId: 'tgt' }],
      blocks: blocks([{ t: text }]),
      canEdit,
      hrefFor,
      ignores,
    })
    expect(plan.edits).toEqual([])
    expect(plan.ignored.map((i) => i.reason)).toEqual(['ignored-match'])
    expect(plan.counts).toEqual({ linked: 0, skipped: 0, ignored: 1 })
  })

  it('ignores a whole target on a page whatever the text', () => {
    const ignores = [ignoreRuleFor(finding(), 'tgt', 'target')]
    const other = finding({
      index: text.length - 8,
      match: 'roadmap',
      candidates: [{ pageId: 'tgt', title: 'T' }],
    })
    expect(ignoreReason({ finding: other, targetPageId: 'tgt' }, ignores)).toBe('ignored-target')
    expect(ignoreReason({ finding: other, targetPageId: 'other' }, ignores)).toBeNull()
  })

  it('remembers an ignore by source, target and folded text only', () => {
    expect(ignoreRuleFor(finding({ match: 'Ahmed' }), 'tgt', 'match')).toEqual({
      sourcePageId: 'src',
      targetPageId: 'tgt',
      scope: 'match',
      matchText: 'ahmed',
    })
    expect(ignoreRuleFor(finding(), 'tgt', 'target').matchText).toBe('')
  })

  it('never nests two mentions in one block', () => {
    const doubled = 'Ahmed and Ahmed'
    const first = finding({ index: 0 })
    const second = finding({ index: 10 })
    const requests: MentionLinkRequest[] = [
      { finding: first, targetPageId: 'tgt' },
      { finding: second, targetPageId: 'tgt' },
    ]
    const plan = planMentionLinks({
      requests,
      blocks: blocks([{ t: doubled }]),
      canEdit,
      hrefFor,
    })
    expect(plan.counts.linked).toBe(2)
    const overlap = planMentionLinks({
      requests: [
        { finding: finding({ index: 0, match: 'Ahmed and' }), targetPageId: 'tgt' },
        { finding: finding({ index: 6, match: 'and Ahmed' }), targetPageId: 'tgt' },
      ],
      blocks: blocks([{ t: doubled }]),
      canEdit,
      hrefFor,
    })
    expect(overlap.skipped.map((s) => s.reason)).toEqual(['overlap'])
  })
})

describe('applyMentionLinkEdits', () => {
  it('turns the matched text into a link and leaves the words alone', () => {
    const runs: Runs = [{ t: text }]
    const plan = planMentionLinks({
      requests: [{ finding: finding(), targetPageId: 'tgt' }],
      blocks: new Map([['b1', runs]]),
      canEdit,
      hrefFor,
    })
    const next = applyMentionLinkEdits(new Map([['b1', runs]]), plan.edits)
    const applied = next.get('b1')
    expect(applied).toBeDefined()
    expect(toPlainText(applied!)).toBe(text)
    expect(applied!.filter((r) => r.m?.href === '/p/tgt').map((r) => r.t)).toEqual(['Ahmed'])
  })

  it('applies a whole link-all batch to one block in one change set', () => {
    const doubled = 'Ahmed and Ahmed'
    const runs: Runs = [{ t: doubled }]
    const plan = planMentionLinks({
      requests: [
        { finding: finding({ index: 0 }), targetPageId: 'tgt' },
        { finding: finding({ index: 10 }), targetPageId: 'tgt' },
      ],
      blocks: new Map([['b1', runs]]),
      canEdit,
      hrefFor,
    })
    const next = applyMentionLinkEdits(new Map([['b1', runs]]), plan.edits)
    expect(next.size).toBe(1)
    const applied = next.get('b1')!
    expect(toPlainText(applied)).toBe(doubled)
    expect(applied.filter((r) => r.m?.href === '/p/tgt')).toHaveLength(2)
  })

  it('leaves a block it has no edit for untouched', () => {
    const runs: Runs = [{ t: text }]
    const next = applyMentionLinkEdits(new Map([['b1', runs]]), [])
    expect(next.size).toBe(0)
  })
})

describe('linkAllConfirmations', () => {
  it('counts what would link and lists the pages that will be skipped for rights', () => {
    const requests = [
      { finding: finding({ sourcePageId: 'open' }), targetPageId: 'tgt' },
      { finding: finding({ sourcePageId: 'locked', index: 0, match: 'We' }), targetPageId: 'tgt' },
      {
        finding: finding({
          sourcePageId: 'open',
          blockId: 'b2',
          candidates: [{ pageId: 'other', title: 'Other' }],
        }),
        targetPageId: 'other',
      },
    ]
    const blocksMap = new Map([
      ['b1', [{ t: text }]],
      ['b2', [{ t: text }]],
    ])
    const plan = planMentionLinks({
      requests,
      blocks: blocksMap,
      canEdit: (pageId) => pageId !== 'locked',
      hrefFor,
    })
    const byTarget = Object.fromEntries(
      linkAllConfirmations(requests, plan).map((c) => [c.targetPageId, c]),
    )
    expect(byTarget.tgt.count).toBe(1)
    expect(byTarget.tgt.pagesWithoutRights).toEqual(['locked'])
    expect(byTarget.tgt.skippedByReason).toEqual({ 'no-rights': 1 })
    expect(byTarget.other.count).toBe(1)
  })
})

describe('remainingMentions', () => {
  it('drops linked and ignored matches at once and keeps skipped ones', () => {
    const linked = finding({ blockId: 'b1', index: text.indexOf('Ahmed') })
    const ignored = finding({ blockId: 'b2', index: text.indexOf('roadmap'), match: 'roadmap' })
    const skipped = finding({ blockId: 'b3', index: 0 })
    const plan = planMentionLinks({
      requests: [
        { finding: linked, targetPageId: 'tgt' },
        { finding: ignored, targetPageId: 'tgt' },
        { finding: skipped, targetPageId: 'tgt' },
      ],
      blocks: new Map([
        ['b1', [{ t: text }]],
        ['b2', [{ t: text }]],
        ['b3', [{ t: 'nothing here' }]],
      ]),
      canEdit,
      hrefFor,
      ignores: [ignoreRuleFor(ignored, 'tgt', 'match')],
    })
    expect(remainingMentions([linked, ignored, skipped], plan).map((f) => f.blockId)).toEqual([
      'b3',
    ])
  })
})
