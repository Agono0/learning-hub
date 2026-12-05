'use client'

/**
 * Channels this hub hosts: who can join, invite links, proposals, analytics
 * and publishing the next version from a deck.
 *
 * Publishing an update here writes the new version to the hosted manifest, so
 * subscribers pick it up on their next check. The merge rules never touch a
 * subscriber's notes, progress or schedule.
 */
import { useCallback, useEffect, useState } from 'react'

import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, Panel, TextField } from '@/ui'
import { shareAction } from './api'
import { DeckPicker } from './DeckPicker'
import { InviteManager } from './InviteManager'
import { PublisherReportQueue } from './PublisherReportQueue'
import type { ChannelManifestView, DeckOptionView, HostedChannelView } from './types'
import { useAppTranslator } from '@/lib/use-app-translator'
import './share-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

interface ProposalView {
  id: string
  authorHandle: string
  title: string
  note: string
  baseVersion: number
  operations: { kind: string }[]
  status: 'open' | 'accepted' | 'declined'
  createdAt: string
  acceptedVersion?: number
}

interface AnalyticsView {
  currentVersion: number
  itemCount: number
  lifetime: { added: number; removed: number; changed: number }
  churnRate: number
  proposals: {
    total: number
    open: number
    accepted: number
    declined: number
    topContributors: { authorHandle: string; accepted: number }[]
  }
}

type Mode = 'invites' | 'proposals' | 'analytics' | 'reports' | 'update' | 'close' | null

export function HostingPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const [hosted, setHosted] = useState<HostedChannelView[] | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [mode, setMode] = useState<Mode>(null)
  const [proposals, setProposals] = useState<ProposalView[]>([])
  const [analytics, setAnalytics] = useState<AnalyticsView | null>(null)
  const [deck, setDeck] = useState<DeckOptionView | null>(null)
  const [changelog, setChangelog] = useState('')
  const [audience, setAudience] = useState<{ subscriberCount: number; asOf: string } | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await shareAction<{ ok: boolean; channels: HostedChannelView[] }>({
        action: 'host-list',
      })
      setHosted(res.channels ?? [])
    } catch (err) {
      setError(writeFailureText(err, 'that change'))
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  function open(channelId: string, next: Mode) {
    setNotice(null)
    setError(null)
    setOpenId(channelId)
    setMode(next)
    setProposals([])
    setAnalytics(null)
    setDeck(null)
    setChangelog('')
    setAudience(null)
    if (next === 'close') void loadAudience(channelId)
    if (next === 'proposals') void loadProposals(channelId)
    if (next === 'analytics') void loadAnalytics(channelId)
  }

  async function loadAudience(channelId: string) {
    const res = await shareAction<{ ok: boolean; subscriberCount?: number; asOf?: string }>({
      action: 'host-close-preview',
      channelId,
    })
    setAudience(
      res.ok && typeof res.subscriberCount === 'number'
        ? { subscriberCount: res.subscriberCount, asOf: res.asOf ?? '' }
        : null,
    )
  }

  async function loadProposals(channelId: string) {
    const res = await shareAction<{ ok: boolean; proposals: ProposalView[] }>({
      action: 'proposal-list',
      channelId,
    })
    setProposals(res.proposals ?? [])
  }

  async function loadAnalytics(channelId: string) {
    const res = await shareAction<{ ok: boolean; analytics?: AnalyticsView }>({
      action: 'host-analytics',
      channelId,
    })
    setAnalytics(res.ok ? (res.analytics ?? null) : null)
  }

  async function decide(proposalId: string, decision: 'accept' | 'decline') {
    setBusy(true)
    setError(null)
    try {
      const res = await shareAction<{ ok: boolean; error?: string; version?: number }>({
        action: 'proposal-decide',
        proposalId,
        decision,
      })
      if (!res.ok) {
        setError(res.error ?? 'Could not record that decision.')
        return
      }
      setNotice(
        decision === 'accept'
          ? `Accepted. The channel is now at version ${res.version}.`
          : 'Proposal declined.',
      )
      if (openId) await loadProposals(openId)
      await load()
    } finally {
      setBusy(false)
    }
  }

  async function closeShare(channelId: string) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const res = await shareAction<{ ok: boolean; error?: string }>({
        action: 'host-close',
        channelId,
      })
      if (!res.ok) {
        setError(res.error ?? 'The share could not be closed.')
        return
      }
      setNotice(t.t('l11b.close.mark'))
      setMode(null)
      await load()
    } catch (err) {
      setError(writeFailureText(err, 'that change'))
    } finally {
      setBusy(false)
    }
  }

  async function unhost(channelId: string) {
    setBusy(true)
    setError(null)
    try {
      await shareAction({ action: 'host-unhost', channelId })
      setNotice('This hub no longer hosts that channel. Existing subscribers keep their copies.')
      setOpenId(null)
      setMode(null)
      await load()
    } finally {
      setBusy(false)
    }
  }

  async function publishUpdate(channel: HostedChannelView) {
    if (!deck) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const hostedCopy = await shareAction<{ ok: boolean; manifest?: ChannelManifestView }>({
        action: 'host-get',
        channelId: channel.channelId,
      })
      if (!hostedCopy.ok || !hostedCopy.manifest) {
        setError('Could not read the hosted channel.')
        return
      }
      const res = await shareAction<{
        ok: boolean
        manifest?: ChannelManifestView
        error?: string
        changeSummary?: { added: string[]; removed: string[]; changed: string[] }
      }>({
        action: 'publish-from-library',
        deckId: deck.id,
        channelId: channel.channelId,
        authorHandle: hostedCopy.manifest.authorHandle,
        visibility: hostedCopy.manifest.visibility,
        manifest: hostedCopy.manifest,
        changelog: changelog.trim() === '' ? 'Update' : changelog.trim(),
        ...(note.trim() === '' ? {} : { note: note.trim() }),
      })
      if (!res.ok || !res.manifest) {
        setError(res.error ?? 'The update could not be published.')
        return
      }
      const summary = res.changeSummary
      setNotice(
        `Published version ${res.manifest.currentVersion}.` +
          (summary
            ? ` ${summary.added.length} added, ${summary.changed.length} changed, ${summary.removed.length} removed.`
            : ''),
      )
      setDeck(null)
      setChangelog('')
      setNote('')
      await load()
    } catch (err) {
      setError(writeFailureText(err, 'that change'))
    } finally {
      setBusy(false)
    }
  }

  if (hosted === null) return <p className="text-sm text-tertiary">Loading hosted channels…</p>
  if (hosted.length === 0) {
    return (
      <Panel title="Hosting">
        <p className="text-sm text-secondary">
          Nothing is hosted here yet. Publish a deck from Share and it appears here, with its link,
          invite links and update controls.
        </p>
      </Panel>
    )
  }

  return (
    <Panel title="Hosting">
      {notice && <Callout tone="success">{notice}</Callout>}
      {error && <Callout tone="warning">{error}</Callout>}
      <ul className="space-y-2">
        {hosted.map((channel) => {
          const openHere = openId === channel.channelId
          return (
            <li
              key={channel.channelId}
              className="space-y-3 rounded-[16px] border border-neutral-200 p-3 dark:border-(--hub-border)"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">{channel.title}</span>
                <Badge tone={channel.type === 'template' ? 'cyan' : 'neutral'}>
                  {channel.type}
                </Badge>
                <Badge tone="neutral">v{channel.currentVersion}</Badge>
                {channel.closedAt && <Badge tone="warning">{t.t('l11b.close.closed')}</Badge>}
                <span className="text-xs text-tertiary">
                  updated {channel.updatedAt.slice(0, 16).replace('T', ' ')}
                </span>
                <div className="flex flex-wrap gap-1">
                  <Button variant="secondary" onClick={() => open(channel.channelId, 'invites')}>
                    Invites
                  </Button>
                  {!channel.closedAt && (
                    <Button variant="secondary" onClick={() => open(channel.channelId, 'update')}>
                      Publish update
                    </Button>
                  )}
                  <Button variant="secondary" onClick={() => open(channel.channelId, 'proposals')}>
                    Proposals
                  </Button>
                  <Button variant="secondary" onClick={() => open(channel.channelId, 'analytics')}>
                    Analytics
                  </Button>
                  <Button variant="secondary" onClick={() => open(channel.channelId, 'reports')}>
                    Reports
                  </Button>
                  {!channel.closedAt && (
                    <Button variant="secondary" onClick={() => open(channel.channelId, 'close')}>
                      {t.t('l11b.close.action')}
                    </Button>
                  )}
                  <Button
                    variant="danger"
                    disabled={busy}
                    onClick={() => void unhost(channel.channelId)}
                  >
                    Stop hosting
                  </Button>
                </div>
              </div>

              {openHere && mode === 'invites' && <InviteManager channelId={channel.channelId} />}

              {/* The queue a publisher acts on: one page of open reports, with the channel's total
                  stated beside it so a paged view never looks like the whole queue. */}
              {openHere && mode === 'reports' && (
                <PublisherReportQueue channelId={channel.channelId} />
              )}

              {openHere && mode === 'update' && (
                <div className="space-y-3">
                  <p className="text-sm text-secondary">
                    Pick the deck again after editing it. The next version is published to
                    subscribers; their notes and progress are untouched.
                  </p>
                  <DeckPicker selectedId={deck?.id ?? null} onSelect={setDeck} />
                  <TextField
                    label="Changelog"
                    value={changelog}
                    onChange={(e) => setChangelog(e.target.value)}
                    placeholder="What changed?"
                  />
                  {/* The one line a subscriber's log shows above the counts (UPN-001): optional,
                      capped, and refused at publish when it carries a link. */}
                  <TextField
                    label="Note for subscribers (optional, one line)"
                    hint="Up to 140 characters, no links. It shows in their update log above the counts."
                    value={note}
                    maxLength={140}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Fixed twelve typos in the Spanish deck"
                  />
                  <Button disabled={!deck || busy} onClick={() => void publishUpdate(channel)}>
                    {busy ? 'Publishing…' : 'Publish next version'}
                  </Button>
                </div>
              )}

              {openHere && mode === 'close' && (
                <div className="space-y-2">
                  <p className="text-sm text-secondary">
                    {audience
                      ? t.t('l11b.close.count', { count: audience.subscriberCount })
                      : 'Counting who this reaches…'}{' '}
                    <span className="text-xs text-tertiary">{t.t('l11b.close.countAsOf')}</span>
                  </p>
                  <p className="text-sm text-secondary">{t.t('l11b.close.linkDies')}</p>
                  <p className="text-sm text-secondary">{t.t('l11b.close.copiesStay')}</p>
                  <p className="text-sm text-secondary">{t.t('l11b.close.oneWay')}</p>
                  <Button
                    variant="danger"
                    disabled={busy}
                    onClick={() => void closeShare(channel.channelId)}
                  >
                    {t.t('l11b.close.confirm')}
                  </Button>
                </div>
              )}

              {openHere && mode === 'proposals' && (
                <div className="space-y-2">
                  {proposals.length === 0 ? (
                    <p className="text-sm text-tertiary">No proposals yet.</p>
                  ) : (
                    <ul className="space-y-2">
                      {proposals.map((proposal) => (
                        <li
                          key={proposal.id}
                          className="rounded-[16px] border border-neutral-200 p-3 text-sm dark:border-(--hub-border)"
                        >
                          <p className="font-medium">{proposal.title}</p>
                          <p className="text-xs text-tertiary">
                            {proposal.authorHandle} · base v{proposal.baseVersion} ·{' '}
                            {proposal.operations.length} change
                            {proposal.operations.length === 1 ? '' : 's'} · {proposal.status}
                          </p>
                          {proposal.note && (
                            <p className="text-xs text-secondary">{proposal.note}</p>
                          )}
                          {proposal.status === 'open' && (
                            <div className="mt-2 flex gap-2">
                              <Button
                                disabled={busy}
                                onClick={() => void decide(proposal.id, 'accept')}
                              >
                                Accept
                              </Button>
                              <Button
                                variant="secondary"
                                disabled={busy}
                                onClick={() => void decide(proposal.id, 'decline')}
                              >
                                Decline
                              </Button>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {openHere && mode === 'analytics' && (
                <div className="text-sm text-secondary">
                  {analytics ? (
                    <ul className="space-y-1">
                      <li>
                        {analytics.itemCount} items at v{analytics.currentVersion}
                      </li>
                      <li>
                        Lifetime: {analytics.lifetime.added} added, {analytics.lifetime.changed}{' '}
                        changed, {analytics.lifetime.removed} removed
                      </li>
                      <li>Churn: {(analytics.churnRate * 100).toFixed(1)}%</li>
                      <li>
                        Proposals: {analytics.proposals.open} open, {analytics.proposals.accepted}{' '}
                        accepted, {analytics.proposals.declined} declined
                      </li>
                    </ul>
                  ) : (
                    <p className="text-tertiary">No analytics yet.</p>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}
