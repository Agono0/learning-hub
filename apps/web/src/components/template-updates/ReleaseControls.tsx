'use client'

/**
 * Creator controls after publishing (VTB-540): the release list with withdraw and yank, the
 * channel pause, and the per-version counts the host already keeps. Nothing here reaches a
 * learner's device: a withdraw hides a release from new installs, a yank stops new applies and
 * leaves a notice with its reason on copies that already took it, and the counts are aggregate.
 */
import React, { useState } from 'react'
import { Badge, Button, Callout, Panel, TextField } from '@/ui'
import {
  appliedNotice,
  creatorInsights,
  liveRelease,
  mayApply,
  pauseChannel,
  resumeChannel,
  visibleToNewInstalls,
  withdraw,
  yank,
  REASON_MAX,
  type ChannelState,
  type InsightInput,
  type ReleaseState,
} from '@learning-hub/core/template-package/release-controls'
import {
  readPausedChannels,
  readReleaseStates,
  savePausedChannel,
  saveReleaseState,
} from '@/lib/template-update-store'
import './template-updates-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

const Ver = ({ v }: { v: string }) => (
  <bdi dir="ltr" className="font-mono">
    {v}
  </bdi>
)

export function ReleaseControls({
  templateId,
  channelId,
  versions,
  insights = [],
  t,
  now = Date.now,
}: {
  templateId: string
  channelId: string | null
  /** Published versions, newest first. */
  versions: string[]
  /** Aggregate counts from the host; a row naming a learner is refused, not shown. */
  insights?: InsightInput[]
  t: T
  now?: () => number
}) {
  const [states, setStates] = useState<Record<string, ReleaseState>>(() =>
    readReleaseStates(templateId),
  )
  const [paused, setPaused] = useState<boolean>(() =>
    channelId ? readPausedChannels()[channelId] === true : false,
  )
  const [reasonFor, setReasonFor] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  const stateOf = (version: string): ReleaseState => states[version] ?? liveRelease(version)

  const save = (state: ReleaseState) => {
    saveReleaseState(templateId, state)
    setStates((prev) => ({ ...prev, [state.version]: state }))
  }

  const doYank = (version: string) => {
    const out = yank(stateOf(version), reason, now())
    if (!out.ok) {
      setError(t(`template.creator.yank.${out.code}`, { max: REASON_MAX }))
      return
    }
    save(out.state)
    setReasonFor(null)
    setReason('')
    setError(null)
  }

  const counts = creatorInsights(insights)

  return (
    <Panel title={t('template.creator.title')} data-testid="release-controls">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-tertiary">{t('template.creator.hint')}</p>
        {channelId && (
          <Button
            variant="secondary"
            onClick={() => {
              const next: ChannelState = paused
                ? resumeChannel({ paused: true })
                : pauseChannel({ paused: false }, now())
              savePausedChannel(channelId, next.paused)
              setPaused(next.paused)
            }}
            data-testid="toggle-pause"
          >
            {t(paused ? 'template.creator.resume' : 'template.creator.pause')}
          </Button>
        )}
      </div>
      <div aria-live="polite" role="status">
        {error && <Callout tone="danger">{error}</Callout>}
      </div>
      {versions.length === 0 ? (
        <p className="text-sm text-tertiary">{t('template.creator.none')}</p>
      ) : (
        <ul className="space-y-2" data-testid="creator-release-list">
          {versions.map((version) => {
            const state = stateOf(version)
            const notice = appliedNotice(state)
            return (
              <li key={version} className="panel-inset space-y-2 p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Ver v={version} />
                  <Badge
                    tone={
                      state.status === 'yanked'
                        ? 'danger'
                        : state.status === 'withdrawn'
                          ? 'warning'
                          : 'success'
                    }
                  >
                    {t(`template.creator.status.${state.status}`)}
                  </Badge>
                  <span className="flex-1" />
                  {state.status === 'live' && (
                    <>
                      <Button
                        variant="ghost"
                        onClick={() => save(withdraw(state, now()))}
                        data-testid={`withdraw-${version}`}
                      >
                        {t('template.creator.withdraw')}
                      </Button>
                      <Button
                        variant="ghost"
                        aria-expanded={reasonFor === version}
                        onClick={() => setReasonFor(reasonFor === version ? null : version)}
                        data-testid={`yank-${version}`}
                      >
                        {t('template.creator.yank')}
                      </Button>
                    </>
                  )}
                </div>
                {notice && (
                  <p className="text-xs text-tertiary">
                    {t(`template.creator.notice.${notice.code}`, { reason: notice.reason ?? '' })}
                  </p>
                )}
                {reasonFor === version && (
                  <div className="space-y-2">
                    <TextField
                      label={t('template.creator.yankReason')}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Button onClick={() => doYank(version)} data-testid="confirm-yank">
                        {t('template.creator.yankConfirm')}
                      </Button>
                      <Button variant="ghost" onClick={() => setReasonFor(null)}>
                        {t('template.creator.cancel')}
                      </Button>
                    </div>
                  </div>
                )}
                <p className="text-xs text-tertiary">
                  {t('template.creator.applies', {
                    yes: mayApply(state) ? 1 : 0,
                    installs: visibleToNewInstalls(state) ? 1 : 0,
                  })}
                </p>
              </li>
            )
          })}
        </ul>
      )}
      <div className="text-xs text-tertiary" data-testid="creator-insights">
        <p>
          {t('template.creator.insights')} <bdi dir="ltr">{counts.totals.manifestFetches}</bdi>
          {' / '}
          <bdi dir="ltr">{counts.totals.downloads}</bdi>
        </p>
        {counts.refusedPerLearner && <p>{t('template.creator.insightsRefused')}</p>}
      </div>
    </Panel>
  )
}
