/**
 * The three plan-sharing panels read their props into something a person can act on (19.14, 19.08).
 *
 * The route tests prove the payloads; this proves the markup: a link is shown once and never again, a
 * countdown share offers no target or copy options, an import preview states what every row would do
 * and refuses to commit when nothing would happen, and the excluded list names fields in the reader's
 * language instead of printing core field names at them.
 *
 * Width and direction are not judged here: happy-dom has no layout, so overflow is proved by
 * `scripts/render-plan-sharing.mjs`, which renders these same panels in a real browser at 360 and 1280
 * in both themes and fails a shot whose page or card is wider than its content.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core'

import {
  PlanSharesPanel,
  type InviteRowView,
  type ShareRowView,
} from '../../src/components/plan-sharing/PlanSharesPanel'
import {
  SharedPlanPanel,
  type SharedPayloadView,
} from '../../src/components/plan-sharing/SharedPlanPanel'
import {
  PlanImportPanel,
  type BatchView,
  type PreviewView,
} from '../../src/components/plan-sharing/PlanImportPanel'

const en = createTranslator('en')
const ar = createTranslator('ar')

const noop = () => {}

const linkShare = (over: Partial<ShareRowView> = {}): ShareRowView => ({
  id: 'share-1',
  visibility: 'link',
  scope: { mode: 'plan', includeExamDate: true, includeTargets: false, allowCopy: false },
  createdAt: Date.UTC(2026, 11, 1),
  revokedAt: null,
  facts: { accepted: [], copies: 0, empty: true },
  ...over,
})

const inviteShare = (over: Partial<ShareRowView> = {}): ShareRowView => ({
  ...linkShare({ id: 'share-2', visibility: 'invite' }),
  ...over,
})

function sharesPanel(over: Partial<React.ComponentProps<typeof PlanSharesPanel>> = {}) {
  return render(
    <PlanSharesPanel
      shares={[linkShare()]}
      invites={[] as InviteRowView[]}
      tokenOnce={null}
      busy={false}
      lang="en"
      onCreate={noop}
      onWithdraw={noop}
      onInvite={noop}
      onCopyLink={noop}
      t={en}
      {...over}
    />,
  )
}

afterEach(cleanup)

describe('the shares panel', () => {
  it('shows the link once, at the moment it is made, and never again', () => {
    const onCopyLink = vi.fn()
    sharesPanel({ tokenOnce: { token: 'tok-abc', shareId: 'share-1' }, onCopyLink })

    expect(screen.getByText(en.t('planShare.linkOnce.title'))).toBeTruthy()
    expect(screen.getByText('/shared/plan/tok-abc')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: en.t('planShare.linkOnce.copy') }))
    expect(onCopyLink).toHaveBeenCalledWith('/shared/plan/tok-abc')

    cleanup()
    sharesPanel({ tokenOnce: null })
    expect(screen.queryByText(en.t('planShare.linkOnce.title'))).toBeNull()
    expect(screen.queryByText(en.t('planShare.linkOnce.copy'))).toBeNull()
  })

  it('says on every share that nothing about viewers is recorded, and withdraws only a live one', () => {
    const onWithdraw = vi.fn()
    sharesPanel({
      shares: [linkShare(), linkShare({ id: 'share-old', revokedAt: Date.UTC(2026, 10, 25) })],
      onWithdraw,
    })

    expect(screen.getAllByText(en.t('planShare.list.noViewers'))).toHaveLength(2)
    expect(screen.getByText(en.t('planShare.list.withdrawn'))).toBeTruthy()
    const withdraw = screen.getAllByRole('button', { name: en.t('planShare.list.withdraw') })
    expect(withdraw).toHaveLength(1)
    fireEvent.click(withdraw[0])
    expect(onWithdraw).toHaveBeenCalledWith('share-1')
  })

  it('sends an invite for the share the handle was typed into', () => {
    const onInvite = vi.fn()
    sharesPanel({
      shares: [inviteShare()],
      invites: [{ id: 'inv-1', shareId: 'share-2', recipientHandle: '@friend', state: 'pending' }],
      onInvite,
    })

    expect(screen.getByText(/@friend/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText(en.t('planShare.invite.handle')), {
      target: { value: '  @study.buddy  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: en.t('planShare.invite.submit') }))
    expect(onInvite).toHaveBeenCalledWith('share-2', '@study.buddy')
  })

  it('takes the target and copy options away for a countdown share', () => {
    const onCreate = vi.fn()
    sharesPanel({ onCreate })

    fireEvent.click(screen.getByLabelText(en.t('planShare.create.mode.countdown')))
    expect(
      (screen.getByLabelText(en.t('planShare.create.includeTargets')) as HTMLInputElement).disabled,
    ).toBe(true)
    expect(
      (screen.getByLabelText(en.t('planShare.create.allowCopy')) as HTMLInputElement).disabled,
    ).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: en.t('planShare.create.submit') }))
    expect(onCreate).toHaveBeenCalledWith({
      visibility: 'link',
      mode: 'countdown',
      includeExamDate: false,
      includeTargets: false,
      allowCopy: false,
    })
  })

  it('is not shown in English when it is asked for Arabic', () => {
    sharesPanel({ lang: 'ar', t: ar })
    const heading = screen.getByRole('heading', { level: 1 }).textContent
    expect(heading).toBe(ar.t('planShare.title'))
    expect(heading).not.toBe(en.t('planShare.title'))
  })
})

const planPayload = (over: Partial<SharedPayloadView> = {}): SharedPayloadView => ({
  mode: 'plan',
  publishedAt: Date.UTC(2026, 11, 1),
  title: 'Study plan',
  examDate: '2027-01-20',
  daysRemaining: 47,
  blocks: [{ title: 'Algebra: quadratics', dailyTarget: 60 }],
  completion: { done: 6, total: 14 },
  copyAllowed: true,
  notes: [],
  excluded: ['noteText', 'cardContents'],
  ...over,
})

function sharedPanel(over: Partial<React.ComponentProps<typeof SharedPlanPanel>> = {}) {
  return render(
    <SharedPlanPanel
      payload={planPayload()}
      copied={false}
      busy={false}
      lang="en"
      onCopy={noop}
      t={en}
      {...over}
    />,
  )
}

describe('the shared-plan panel', () => {
  it('renders the plan and the progress a plan share was allowed to show', () => {
    sharedPanel()
    expect(screen.getByText('Algebra: quadratics')).toBeTruthy()
    expect(screen.getByText('60 min')).toBeTruthy()
    expect(screen.getByText('6 of 14 done')).toBeTruthy()
  })

  it('shows no block titles at all on a countdown share', () => {
    sharedPanel({
      payload: planPayload({ mode: 'countdown', blocks: undefined, completion: undefined }),
    })
    expect(screen.getByText(en.t('planShare.view.countdownTitle'))).toBeTruthy()
    expect(screen.queryByText('Algebra: quadratics')).toBeNull()
    expect(screen.queryByText('6 of 14 done')).toBeNull()
  })

  it('names the fields that were left out in the reader language, not as core field names', () => {
    sharedPanel()
    const line = screen.getByText(/^Left out by the owner:/).textContent ?? ''
    expect(line).toContain('your notes')
    expect(line).toContain('card contents')
    expect(line).not.toContain('noteText')
    expect(line).not.toContain('cardContents')
  })

  it('offers copy only when the owner turned it on, and asks before it replaces anything', () => {
    const onCopy = vi.fn()
    sharedPanel({ onCopy })
    fireEvent.click(screen.getByRole('button', { name: en.t('planShare.view.copy') }))
    expect(onCopy).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: en.t('planShare.view.copyConfirm') }))
    expect(onCopy).toHaveBeenCalledTimes(1)

    cleanup()
    sharedPanel({ payload: planPayload({ copyAllowed: false }) })
    expect(screen.getByText(en.t('planShare.view.copyOff'))).toBeTruthy()
    expect(screen.queryByRole('button', { name: en.t('planShare.view.copy') })).toBeNull()
  })
})

const preview = (over: Partial<PreviewView> = {}): PreviewView => ({
  rows: [
    { row: 2, action: 'create', title: 'Read chapter 4', dueDate: '2027-01-20', minutes: 45 },
    { row: 3, action: 'merge', title: 'Problem set 3', dueDate: '2027-01-22' },
    { row: 4, action: 'skip', reason: 'noTitle' },
  ],
  counts: { create: 1, merge: 1, skip: 1 },
  skipped: [{ row: 4, reason: 'noTitle' }],
  ...over,
})

const batch = (over: Partial<BatchView> = {}): BatchView => ({
  id: 'batch-1',
  rowCount: 3,
  createdAt: Date.UTC(2026, 11, 4),
  undoneAt: null,
  created: 2,
  filled: 1,
  ...over,
})

function importPanel(over: Partial<React.ComponentProps<typeof PlanImportPanel>> = {}) {
  return render(
    <PlanImportPanel
      preview={null}
      batches={[]}
      busy={false}
      lang="en"
      onPreview={noop}
      onCommit={noop}
      onUndo={noop}
      t={en}
      {...over}
    />,
  )
}

describe('the import panel', () => {
  it('will not preview an empty file', () => {
    importPanel()
    const previewButton = screen.getByRole('button', {
      name: en.t('planShare.import.preview'),
    }) as HTMLButtonElement
    expect(previewButton.disabled).toBe(true)
  })

  it('states what every row would do before anything is written', () => {
    importPanel({ preview: preview() })
    expect(
      screen.getByText(en.t('planShare.import.counts', { create: '1', merge: '1', skip: '1' })),
    ).toBeTruthy()
    expect(screen.getByText('Read chapter 4')).toBeTruthy()
    expect(
      screen.getByText(
        `${en.t('planShare.import.action.skip')} · ${en.t('planShare.import.reason.noTitle')}`,
      ),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: en.t('planShare.import.commit') })).toBeTruthy()
  })

  it('will not commit a preview that would change nothing', () => {
    importPanel({ preview: preview({ counts: { create: 0, merge: 0, skip: 3 } }) })
    const commit = screen.getByRole('button', {
      name: en.t('planShare.import.commit'),
    }) as HTMLButtonElement
    expect(commit.disabled).toBe(true)
  })

  it('offers undo on a live batch and says so once it is undone', () => {
    const onUndo = vi.fn()
    importPanel({
      batches: [batch(), batch({ id: 'batch-old', undoneAt: Date.UTC(2026, 10, 28) })],
      onUndo,
    })

    const undo = screen.getAllByRole('button', { name: en.t('planShare.import.undo') })
    expect(undo).toHaveLength(1)
    fireEvent.click(undo[0])
    expect(onUndo).toHaveBeenCalledWith('batch-1')
    expect(screen.getByText(en.t('planShare.import.undone'))).toBeTruthy()
  })

  it('says there are no past imports rather than showing an empty list', () => {
    importPanel({ batches: [] })
    expect(screen.getByText(en.t('planShare.import.noBatches'))).toBeTruthy()
  })
})
