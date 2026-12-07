'use client'

/**
 * The template update surface (VTB-520, VTB-521, VTB-530, VTB-511): for every installed copy it
 * says whether a newer release exists, what the learner would be taking (version, level, the
 * creator's note, the summary generated from the diff, whether it touches their data, size), applies
 * it with a snapshot first, shows what the update did, and keeps the history with a way back.
 *
 * Checks follow VTB-521: a page open checks at most once per six hours per template, "check now"
 * always runs, and a host that has not answered for 30 days is called out once. Nothing here polls
 * in the background.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Button, Callout, Panel } from '@/ui'
import type { StoredRelease } from '@learning-hub/core/template-editor'
import { compareVersions, parseVersion } from '@learning-hub/core/template-package/version'
import type { StoredInstall, UpdateRecord } from '@learning-hub/core/template-package/install-store'
import type { TemplateDocument } from '@learning-hub/core/template-doc'
import { diffReleases } from '@learning-hub/core/template-package/diff'
import {
  EMPTY_CHECK_STATE,
  shouldCheck,
  recordCheck,
  staleNoticeDue,
  markStaleNotified,
  STALE_AFTER_DAYS,
  type CheckState,
  type CheckTrigger,
} from '@learning-hub/core/template-package/update-check'
import {
  pruneSnapshots,
  planRollback,
  SNAPSHOT_RETENTION_MS,
} from '@learning-hub/core/template-package/snapshot'
import { resultSummary } from '@learning-hub/core/template-package/conflicts'
import type { MergeConflict } from '@learning-hub/core/template-package/merge'
import {
  applyUpdateAtomically,
  mayApplyNow,
  pendingUpdate,
  rollbackToSnapshot,
  type PendingRelease,
  type PendingUpdate,
} from '@learning-hub/core/template-package/update-flow'
import {
  readCheck,
  readAutoApply,
  readPin,
  readSnapshots,
  saveCheck,
  saveAutoApply,
  savePin,
  saveSnapshots,
} from '@/lib/template-update-store'
import { useAppFormatters } from '@/lib/format'
import { UpdateResultSheet } from './UpdateResultSheet'
import './template-updates-lane-catalogs'

type UpdateRelease = StoredRelease & Pick<PendingRelease, 'changeLog'>

type T = (key: string, params?: Record<string, string | number>) => string

const Ver = ({ v }: { v: string }) => (
  <bdi dir="ltr" className="font-mono">
    {v}
  </bdi>
)

/** The newest release of this template that is above the installed version. */
export function newestRelease(
  install: StoredInstall,
  releases: readonly UpdateRelease[],
): UpdateRelease | null {
  const have = parseVersion(install.install.version)
  if (!have) return null
  let best: UpdateRelease | null = null
  for (const r of releases) {
    if (r.doc.templateId !== install.install.templateId) continue
    const next = parseVersion(r.version)
    if (!next || compareVersions(next, have) <= 0) continue
    if (!best || compareVersions(next, parseVersion(best.version) ?? have) > 0) best = r
  }
  return best
}

interface CheckAnswer {
  status: number | null
  etag?: string | null
}

/**
 * One check against the local release feed. A hosted feed passes its own answer here; a release
 * that is not newer is a 304, so nothing is downloaded and the ETag stays.
 */
export function localFeedAnswer(
  install: StoredInstall,
  releases: readonly UpdateRelease[],
): CheckAnswer {
  const next = newestRelease(install, releases)
  return next ? { status: 200, etag: `"${next.version}"` } : { status: 304, etag: null }
}

export function TemplateUpdatesSection({
  installs,
  releases,
  onChange,
  onOpenTemplate,
  t,
  now = Date.now,
  checkAnswer = localFeedAnswer,
  connection = { saveData: false, metered: false },
}: {
  installs: StoredInstall[]
  /** Releases per template id, from the drafts store or a hosted manifest. */
  releases: Record<string, UpdateRelease[]>
  onChange: (next: StoredInstall[]) => void
  /** The copy currently open in the reader, if any: rule 6 waits while it is open. */
  onOpenTemplate?: string | null
  t: T
  now?: () => number
  checkAnswer?: (install: StoredInstall, releases: readonly UpdateRelease[]) => CheckAnswer
  connection?: { saveData: boolean; metered: boolean }
}) {
  const [checks, setChecks] = useState<Record<string, CheckState>>({})
  const [openId, setOpenId] = useState<string | null>(null)
  const [result, setResult] = useState<{
    installId: string
    conflicts: MergeConflict[]
    creatorDoc: TemplateDocument
    summary: ReturnType<typeof resultSummary>
    version: string
  } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  // The app's own formatter: the reader's locale, calendar and numeral choice, not a raw Intl call.
  const { date: formatDate } = useAppFormatters()
  const fmt = (ms: number) => formatDate(new Date(ms), { dateStyle: 'medium', timeStyle: 'short' })
  const at = now()

  useEffect(() => {
    const loaded: Record<string, CheckState> = {}
    for (const s of installs) loaded[s.id] = readCheck(s.id) ?? EMPTY_CHECK_STATE
    setChecks(loaded)
  }, [installs])

  const runCheck = useCallback(
    (install: StoredInstall, trigger: CheckTrigger) => {
      const state = readCheck(install.id) ?? EMPTY_CHECK_STATE
      // The two fields are read one by one, so the dependency list below names exactly what this
      // callback captures: spreading `connection` captured the object and made the list a guess.
      if (
        !shouldCheck(state, trigger, {
          now: now(),
          metered: connection.metered,
          saveData: connection.saveData,
        }).check
      )
        return
      const answer = checkAnswer(install, releases[install.install.templateId] ?? [])
      let next = recordCheck(
        state,
        {
          status:
            answer.status === 304 ? 'unchanged' : answer.status === 200 ? 'available' : 'failed',
        },
        now(),
      )
      if (staleNoticeDue(next, now())) {
        next = markStaleNotified(next, now())
        setNotice(t('template.updates.check.stale', { days: STALE_AFTER_DAYS }))
      }
      saveCheck(install.id, next)
      setChecks((prev) => ({ ...prev, [install.id]: next }))
    },
    [checkAnswer, connection.metered, connection.saveData, now, releases, t],
  )

  useEffect(() => {
    for (const s of installs) runCheck(s, 'page-open')
  }, [installs, runCheck])

  const apply = (install: StoredInstall, release: UpdateRelease) => {
    const pending = pendingUpdate(install.install, release as PendingRelease)
    if (!pending) return
    const snapshotId = `${install.id}-${release.version}-${at}`
    const previous = readSnapshots(install.id)
    const out = applyUpdateAtomically({
      stored: install,
      release: { version: release.version, doc: release.doc, changeLog: release.changeLog ?? null },
      now: at,
      snapshotId,
      store: {
        snapshot: (snap) => {
          const kept = pruneSnapshots([snap, ...previous], at).kept
          if (!saveSnapshots(install.id, kept)) throw new Error('Snapshot could not be saved')
        },
        saveInstall: (next) => {
          const list = installs.map((x) => (x.id === next.id ? next : x))
          onChange(list)
        },
      },
    })
    setOpenId(null)
    if (!out.ok) {
      setNotice(
        out.restored
          ? t('template.updates.apply.failedRestored', { reason: out.message })
          : t('template.updates.apply.failed', { reason: out.message }),
      )
      setTick((n) => n + 1)
      return
    }
    const summary = resultSummary(
      { conflicts: out.conflicts, install: out.install.install },
      install.install,
      diffReleases(install.install.base, release.doc),
    )
    setResult({
      installId: install.id,
      conflicts: out.conflicts,
      creatorDoc: release.doc,
      summary,
      version: release.version,
    })
    setNotice(t('template.updates.apply.done', { version: release.version }))
  }

  const rollback = (install: StoredInstall) => {
    const plan = planRollback(readSnapshots(install.id), install.id, at)
    if (!plan.allowed) return
    const snapshot = plan.snapshot
    const out = rollbackToSnapshot({
      stored: install,
      snapshot,
      now: at,
      store: {
        saveInstall: (next) => onChange(installs.map((x) => (x.id === next.id ? next : x))),
      },
    })
    if (out.ok) {
      // The sheet described the update that was just undone; leaving it open would show its
      // counts and conflicts under the version we went back to.
      setResult(null)
      savePin(install.id, { version: snapshot.version, at })
      setNotice(t('template.updates.rollback.done', { version: snapshot.version }))
      setTick((n) => n + 1)
    } else {
      setNotice(t('template.updates.rollback.failed'))
    }
  }

  const rows = useMemo(() => {
    // `readPin` reads storage, which a memo cannot see, so a rollback bumps `tick` to rebuild
    // these rows. The counter is read here rather than listed as a dependency nothing uses.
    void tick
    return installs.map((install) => {
      const list = releases[install.install.templateId] ?? []
      const release = newestRelease(install, list)
      const pin = readPin(install.id)
      const pending = release ? pendingUpdate(install.install, release as PendingRelease) : null
      return {
        install,
        release,
        pending,
        pinned: pin !== null && pin.version === install.install.version,
      }
    })
  }, [installs, releases, tick])

  const waiting = rows.filter((r) => r.pending && !r.pinned).length
  // A pinned copy has a newer release it was deliberately held back from: "up to date" would be
  // false, and the row already says it was skipped.
  const skipped = rows.filter((r) => r.pending && r.pinned).length
  const snapshots = (install: StoredInstall) =>
    readSnapshots(install.id).filter((s) => at - s.createdAt <= SNAPSHOT_RETENTION_MS)

  if (installs.length === 0) return null

  return (
    <Panel title={t('template.updates.title')} data-testid="template-updates">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          {waiting > 0 ? (
            <Badge tone="accent">{t('template.updates.pending', { count: waiting })}</Badge>
          ) : skipped > 0 ? (
            <Badge tone="neutral">{t('template.updates.skippedCount', { count: skipped })}</Badge>
          ) : (
            <Badge tone="neutral">{t('template.updates.upToDate')}</Badge>
          )}
          {installs.map((s) => {
            const state = checks[s.id]
            if (!state || state.lastCheckedAt === null) return null
            return (
              <span key={s.id} className="text-xs text-tertiary">
                {t('template.updates.lastChecked', {
                  when: fmt(state.lastCheckedAt ?? at),
                })}
              </span>
            )
          })}
        </div>
        <Button
          variant="secondary"
          onClick={() => installs.forEach((s) => runCheck(s, 'manual'))}
          data-testid="check-now"
        >
          {t('template.updates.checkNow')}
        </Button>
      </div>
      <div aria-live="polite" role="status">
        {notice && <Callout tone="neutral">{notice}</Callout>}
      </div>

      <ul className="space-y-2">
        {rows.map(({ install, release, pending, pinned }) => {
          const history: UpdateRecord[] = install.updates
          const back = snapshots(install)[0]
          const autoApply = readAutoApply(install.install.templateId)
          const open = onOpenTemplate === install.id
          return (
            <li key={install.id} className="panel-inset space-y-2 p-3" data-testid="update-row">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0 flex-1">
                  <div dir="auto" className="truncate font-medium">
                    {install.install.doc.title}
                  </div>
                  <div className="text-xs text-tertiary">
                    {t('template.updates.installedAt', { version: install.install.version })}
                  </div>
                </div>
                {pending && !pinned ? (
                  <Button
                    variant="secondary"
                    aria-expanded={openId === install.id}
                    onClick={() => setOpenId(openId === install.id ? null : install.id)}
                    data-testid="review-update"
                  >
                    {t('template.updates.review')}
                  </Button>
                ) : pinned ? (
                  <Badge tone="neutral">{t('template.updates.skipped')}</Badge>
                ) : (
                  <Badge tone="success">{t('template.updates.upToDate')}</Badge>
                )}
              </div>

              {openId === install.id && pending && release && (
                <div
                  className="space-y-2 border-t border-neutral-200 pt-2 text-sm dark:border-(--hub-border)"
                  data-testid="update-sheet"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={pending.level === 'major' ? 'warning' : 'neutral'}>
                      {t(`template.level.${pending.level}`)}
                    </Badge>
                    <span>
                      <Ver v={pending.fromVersion} /> → <Ver v={pending.toVersion} />
                    </span>
                    <span className="text-xs text-tertiary">
                      {t('template.updates.size', {
                        kb: Math.max(1, Math.round(pending.sizeBytes / 1024)),
                      })}
                    </span>
                  </div>
                  {pending.note ? (
                    <p dir="auto" data-testid="change-note">
                      {pending.note}
                    </p>
                  ) : null}
                  {pending.summary && (
                    <p className="text-xs text-tertiary" data-testid="generated-summary">
                      {t('template.updates.summary', {
                        pages:
                          pending.summary.pages.added +
                          pending.summary.pages.removed +
                          pending.summary.pages.changed,
                        widgets: pending.summary.widgets,
                        strings: pending.summary.strings,
                      })}
                    </p>
                  )}
                  {pending.touchesData && (
                    <Callout tone="neutral">{t('template.updates.touchesData')}</Callout>
                  )}
                  {pending.level === 'major' && <p>{t('template.updates.major')}</p>}
                  {open && <p>{t('template.updates.openNow')}</p>}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      disabled={
                        !mayApplyNow({
                          level: pending.level,
                          autoApply,
                          templateOpen: open,
                          pinned,
                          tapped: true,
                        }) && open
                      }
                      onClick={() => apply(install, release)}
                      data-testid="apply-update"
                    >
                      {t('template.updates.apply')}
                    </Button>
                    <label className="flex items-center gap-2 text-xs text-tertiary py-0.5 [@media(pointer:coarse)]:min-h-11">
                      <input
                        type="checkbox"
                        checked={autoApply}
                        onChange={(e) => {
                          saveAutoApply(install.install.templateId, e.target.checked)
                          setTick((n) => n + 1)
                        }}
                      />
                      {t('template.updates.autoApply')}
                    </label>
                  </div>
                </div>
              )}

              {history.length > 0 && (
                <details className="text-xs text-tertiary" data-testid="update-history">
                  <summary>{t('template.updates.history', { count: history.length })}</summary>
                  <ul className="space-y-1 pt-1">
                    {history.map((u) => (
                      <li key={`${u.to}-${u.at}`} dir="auto">
                        <bdi dir="ltr">
                          {u.from} → {u.to}
                        </bdi>{' '}
                        · {fmt(u.at)}
                        {u.conflicts.length > 0
                          ? ` · ${t('template.updates.historyConflicts', { count: u.conflicts.length })}`
                          : ''}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              {back && (
                <Button variant="ghost" onClick={() => rollback(install)} data-testid="rollback">
                  {t('template.updates.rollback', { version: back.version })}
                </Button>
              )}
            </li>
          )
        })}
      </ul>

      {result && (
        <UpdateResultSheet
          install={installs.find((s) => s.id === result.installId)?.install ?? installs[0].install}
          version={result.version}
          creatorDoc={result.creatorDoc}
          conflicts={result.conflicts}
          summary={result.summary}
          resolved={{}}
          onTakeNew={(c) => {
            setResult({ ...result, conflicts: result.conflicts.filter((x) => x !== c) })
            setNotice(t('template.updates.conflict.tookNew'))
          }}
          onUndo={() => setNotice(t('template.updates.conflict.undo'))}
          onClose={() => setResult(null)}
          t={t}
        />
      )}
    </Panel>
  )
}
