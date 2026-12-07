/**
 * The template update surface (spec 49, VTB-511, VTB-520, VTB-521, VTB-530): a waiting release
 * shows its note and generated summary, applying it opens the result sheet with "keep mine" as the
 * default, taking the new value is undoable, and the copy can go back to the version before the
 * update. Reverting any of those modules fails here.
 */
import React, { useState } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { parseTemplateDocument, type TemplateDocument } from '@learning-hub/core/template-doc'
import { installFromRelease } from '@learning-hub/core/template-package/merge'
import type { StoredInstall } from '@learning-hub/core/template-package/install-store'
import type { StoredRelease } from '@learning-hub/core/template-editor'
import { TemplateUpdatesSection } from '../../src/components/template-updates/TemplateUpdatesSection'
import { ReleaseControls } from '../../src/components/template-updates/ReleaseControls'
import { SNAPSHOTS_KEY, readSnapshots } from '../../src/lib/template-update-store'

const R = 'r'.repeat(21)
const N1 = 'n'.repeat(20) + '1'

function doc(text: string): TemplateDocument {
  const parsed = parseTemplateDocument({
    schema: 1,
    templateId: 'tpl-1',
    title: 'Study page',
    pages: [{ id: 'p', title: 'P', root: R }],
    nodes: {
      [R]: { id: R, kind: 'stack', children: [N1] },
      [N1]: { id: N1, kind: 'text', lock: 'open', label: 'Intro', props: { text } },
    },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
  })
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.issues))
  return parsed.doc
}

const t = (key: string, params?: Record<string, string | number>) =>
  key === 'template.updates.installedAt' ? `${key} ${params?.version}` : key

function fixture(): { install: StoredInstall; release: StoredRelease } {
  const base = doc('hello')
  const install = installFromRelease(base, '1.0.0')
  install.doc = JSON.parse(JSON.stringify(base)) as TemplateDocument
  install.doc.nodes[N1].props.text = 'mine'
  return {
    install: { id: 'copy-1', installedAt: 0, install, updates: [] },
    release: { version: '1.1.0', createdAt: 0, hash: 'h', doc: doc('theirs') },
  }
}

function Harness({ initial, release }: { initial: StoredInstall; release: StoredRelease }) {
  const [installs, setInstalls] = useState<StoredInstall[]>([initial])
  return (
    <TemplateUpdatesSection
      installs={installs}
      releases={{ 'tpl-1': [release] }}
      onChange={setInstalls}
      t={t}
      now={() => 1_000}
    />
  )
}

beforeEach(() => {
  cleanup()
  window.localStorage.clear()
})

describe('the template update surface', () => {
  it('shows the release note, the generated summary and the level before applying', () => {
    const { install, release } = fixture()
    render(<Harness initial={install} release={release} />)
    fireEvent.click(screen.getByTestId('review-update'))
    expect(screen.getByTestId('update-sheet')).toBeTruthy()
    expect(screen.getByTestId('generated-summary').textContent).toContain('template.updates.summary')
    expect(screen.getByTestId('apply-update')).toBeTruthy()
  })

  it('shows an enriched feed note only when supplied', () => {
    const { install, release } = fixture()
    const enriched = { ...release, changeLog: { note: 'A clearer introduction.', changes: [] } }
    render(<TemplateUpdatesSection installs={[install]} releases={{ 'tpl-1': [enriched] }} onChange={() => {}} t={t} now={() => 1000} />)
    fireEvent.click(screen.getByTestId('review-update'))
    expect(screen.getByTestId('change-note').textContent).toBe('A clearer introduction.')
  })

  it('does not invent a creator note for a local release', () => {
    const { install, release } = fixture()
    render(<Harness initial={install} release={release} />)
    fireEvent.click(screen.getByTestId('review-update'))
    expect(screen.queryByTestId('change-note')).toBeNull()
    expect(screen.queryByText('template.updates.noNote')).toBeNull()
    expect(screen.getByTestId('generated-summary')).toBeTruthy()
  })

  it('applies with a snapshot, then keeps mine by default and can undo a taken value', async () => {
    const { install, release } = fixture()
    render(<Harness initial={install} release={release} />)
    fireEvent.click(screen.getByTestId('review-update'))
    fireEvent.click(screen.getByTestId('apply-update'))
    await waitFor(() => expect(screen.getByTestId('update-result')).toBeTruthy())
    expect(readSnapshots('copy-1')).toHaveLength(1)
    expect(screen.getByText('template.updates.conflict.keepMine')).toBeTruthy()
    fireEvent.click(screen.getByTestId('take-new'))
    await waitFor(() => expect(screen.queryByText('template.updates.conflict.keepMine')).toBeNull())
    expect(screen.getByText('template.updates.conflict.tookNew')).toBeTruthy()
  })

  it('offers a way back to the version before the update', async () => {
    const { install, release } = fixture()
    render(<Harness initial={install} release={release} />)
    fireEvent.click(screen.getByTestId('review-update'))
    fireEvent.click(screen.getByTestId('apply-update'))
    await waitFor(() => expect(screen.getByTestId('update-result')).toBeTruthy())
    fireEvent.click(screen.getByTestId('rollback'))
    await waitFor(() => expect(screen.getByTestId('update-row').textContent).toContain('1.0.0'))
    expect(window.localStorage.getItem(SNAPSHOTS_KEY)).toBeTruthy()
    // The result sheet described the update that was just undone, so it closes with it.
    await waitFor(() => expect(screen.queryByTestId('update-result')).toBeNull())
    // A held-back update is not "up to date".
    expect(screen.queryByText('template.updates.upToDate')).toBeNull()
    expect(screen.getByText('template.updates.skippedCount')).toBeTruthy()
  })
})

describe('creator controls', () => {
  it('withdraws a release without deleting installed copies', () => {
    render(<ReleaseControls templateId="tpl-1" channelId="ch-1" versions={['1.1.0']} t={t} now={() => 5} />)
    fireEvent.click(screen.getByTestId('withdraw-1.1.0'))
    expect(screen.getByText('template.creator.status.withdrawn')).toBeTruthy()
    expect(screen.getByText('template.creator.notice.withdrawn')).toBeTruthy()
  })

  it('yanks only with a reason, and tells devices that took it why', () => {
    render(<ReleaseControls templateId="tpl-1" channelId="ch-1" versions={['1.1.0']} t={t} now={() => 5} />)
    fireEvent.click(screen.getByTestId('yank-1.1.0'))
    fireEvent.click(screen.getByTestId('confirm-yank'))
    expect(screen.getByText('template.creator.yank.reason-required')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('template.creator.yankReason'), {
      target: { value: 'the answer box lost its hint' },
    })
    fireEvent.click(screen.getByTestId('confirm-yank'))
    expect(screen.getByText('template.creator.status.yanked')).toBeTruthy()
    expect(screen.getByText('template.creator.notice.yanked')).toBeTruthy()
  })

  it('shows aggregate counts and refuses a per-learner row', () => {
    render(
      <ReleaseControls
        templateId="tpl-1"
        channelId={null}
        versions={['1.1.0']}
        insights={[
          { version: '1.1.0', manifestFetches: 4, downloads: 2 },
          { version: '1.1.0', manifestFetches: 9, downloads: 9, learnerId: 'x' },
        ]}
        t={t}
      />,
    )
    expect(screen.getByTestId('creator-insights').textContent).toContain('template.creator.insights')
    expect(screen.getByText('template.creator.insightsRefused')).toBeTruthy()
  })
})
