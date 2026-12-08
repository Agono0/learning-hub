'use client'

/**
 * Workspace audit log screen (PRM-040 to PRM-046). One page of events at a time, filtered and
 * paged with a keyset cursor, grouped by day in the reader's timezone, with CSV and JSON export
 * for the whole range.
 *
 * The admin surface has no sign-in yet, so the screen asks which workspace and which member to
 * read as; a member without `audit.read` sees only events about themselves, and someone who is
 * not a member sees an empty page rather than a refusal. Everything that can be computed is
 * computed in `@/lib/workspace-audit-controller`, so this file only draws and forwards input.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, RefreshCw, ScrollText, SlidersHorizontal } from 'lucide-react'
import { Button, Callout, EmptyState, PageHeader, Skeleton, TextField } from '@/ui'
import { AuditIntegrityPanel } from '@/components/AuditIntegrityPanel'
import { useStoredSetting } from '@/lib/settings-store'
import { apiDownload, apiGet } from '@/lib/transport'
import {
  AUDIT_ACTION_CHOICES,
  AuditPager,
  EMPTY_AUDIT_FILTER,
  actionParts,
  auditExportHref,
  auditQueryParams,
  defaultRange,
  emptyMessageKey,
  groupRowsByDay,
  hasFilters,
  toggleValue,
  valueDelta,
  type AuditEmptyKind,
  type AuditFilterState,
  type AuditPage,
  type AuditRowView,
} from '@/lib/workspace-audit-controller'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'
import '@/ui/lane-catalogs/subsets/src-components--l5-security-vault'
import '@/ui/lane-catalogs/subsets/src-components--l5c-permissions-audit'

interface WorkspaceRow {
  id: string
  name: string
  slug: string
}

interface MemberRow {
  id: string
  role: string
  displayName?: string | null
  email?: string | null
  state?: string
}

const RETENTION_DAYS = 90

export function WorkspaceAuditStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const timeZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', [])

  const [workspaces, setWorkspaces] = useState<WorkspaceRow[] | null>(null)
  const [workspacesFailed, setWorkspacesFailed] = useState(false)
  const [workspacesAttempt, setWorkspacesAttempt] = useState(0)
  const [workspaceId, setWorkspaceId] = useState('')
  const [members, setMembers] = useState<MemberRow[] | null>(null)
  const [membersFailed, setMembersFailed] = useState(false)
  const [membersAttempt, setMembersAttempt] = useState(0)
  const [viewerId, setViewerId] = useState('')

  const [draft, setDraft] = useState<AuditFilterState>(() => ({
    ...EMPTY_AUDIT_FILTER,
    ...defaultRange(Date.now(), RETENTION_DAYS),
  }))
  const [filter, setFilter] = useState<AuditFilterState>(() => ({
    ...EMPTY_AUDIT_FILTER,
    ...defaultRange(Date.now(), RETENTION_DAYS),
  }))
  const [showFilters, setShowFilters] = useState(false)

  const [rows, setRows] = useState<AuditRowView[]>([])
  const [empty, setEmpty] = useState<AuditEmptyKind>(null)
  const [clamped, setClamped] = useState(false)
  const [truncated, setTruncated] = useState(false)
  // null until the server has answered: a permission flag must not start permissive.
  const [canReadAll, setCanReadAll] = useState<boolean | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [failed, setFailed] = useState(false)
  const [exportFailed, setExportFailed] = useState(false)

  const pager = useRef(new AuditPager()).current
  const generation = useRef(0)

  // Workspaces: the first picker. Loaded again only when the user asks for a retry.
  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void workspacesAttempt
    let alive = true
    setWorkspacesFailed(false)
    apiGet<{ workspaces?: WorkspaceRow[] }>('/api/admin/workspaces')
      .then((body) => {
        if (!alive) return
        const list = body.workspaces ?? []
        setWorkspaces(list)
        setWorkspaceId((cur) => cur || (list[0]?.id ?? ''))
      })
      .catch(() => alive && setWorkspacesFailed(true))
    return () => {
      alive = false
    }
  }, [workspacesAttempt])

  // Members of the chosen workspace: the "read as" picker.
  useEffect(() => {
    if (!workspaceId) return
    // retry counter: bumping it re-runs this effect
    void membersAttempt
    let alive = true
    setMembers(null)
    setMembersFailed(false)
    apiGet<{ members?: MemberRow[] }>('/api/admin/members', { workspaceId })
      .then((body) => {
        if (!alive) return
        const list = body.members ?? []
        setMembers(list)
        setViewerId((cur) =>
          list.some((m) => m.id === cur) ? cur : (list.find((m) => m.role === 'owner')?.id ?? ''),
        )
      })
      .catch(() => {
        if (!alive) return
        // A failed request is not an empty workspace, and it must not leave a stale viewer behind.
        setMembers([])
        setViewerId('')
        setMembersFailed(true)
      })
    return () => {
      alive = false
    }
  }, [workspaceId, membersAttempt])

  const load = useCallback(
    async (mode: 'first' | 'more') => {
      if (!workspaceId || !viewerId) return
      const gen = mode === 'first' ? pager.reset() : pager.current()
      generation.current = gen
      if (mode === 'first') {
        setLoading(true)
        setFailed(false)
      } else {
        setLoadingMore(true)
      }
      try {
        const page = await apiGet<AuditPage>(
          '/api/admin/audit',
          auditQueryParams({
            workspaceId,
            viewerMemberId: viewerId,
            filter,
            cursor: mode === 'more' ? pager.nextCursor : null,
            limit: pager.limit,
            retentionDays: RETENTION_DAYS,
          }),
        )
        if (!pager.append(page, generation.current)) return
        setRows([...pager.loaded])
        setEmpty(page.empty)
        setClamped(page.clamped)
        setTruncated(page.truncated)
        setCanReadAll(page.canReadAll)
      } catch {
        setFailed(true)
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [filter, pager, viewerId, workspaceId],
  )

  useEffect(() => {
    if (!workspaceId || !viewerId) return
    void load('first')
  }, [load, viewerId, workspaceId])

  const memberLabel = (id: string) => {
    const m = members?.find((x) => x.id === id)
    if (!m) return id
    return m.displayName || m.email || id
  }

  const timeFormat = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        hour: '2-digit',
        minute: '2-digit',
        timeZone,
      }),
    [locale, timeZone],
  )

  const dayLabel = (day: string) => {
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date())
    const yesterday = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(Date.now() - 86_400_000))
    if (day === today) return t('audit.day.today')
    if (day === yesterday) return t('audit.day.yesterday')
    return new Intl.DateTimeFormat(locale, {
      timeZone,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(`${day}T12:00:00Z`))
  }

  const grouped = useMemo(() => groupRowsByDay(rows, timeZone), [rows, timeZone])
  const filtersActive = hasFilters(filter)
  const exportHref = (format: 'csv' | 'json') =>
    auditExportHref(
      { workspaceId, viewerMemberId: viewerId, filter, retentionDays: RETENTION_DAYS },
      format,
    )

  const runExport = async (format: 'csv' | 'json') => {
    setExportFailed(false)
    try {
      // `audit.` + the format, built without a template: `audit.` is also a catalog family, and a
      // template that starts with it reads as a key family to check:i18n-key-families.
      await apiDownload(exportHref(format), 'audit.' + format)
    } catch {
      // A download that never arrived is not an export that happened.
      setExportFailed(true)
    }
  }

  if (workspacesFailed) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('audit.title')} subtitle={t('audit.subtitle')} />
        <Callout tone="danger">
          <p>{t('audit.error.title')}</p>
          <Button
            variant="ghost"
            onClick={() => setWorkspacesAttempt((n) => n + 1)}
            className="mt-2 gap-2"
          >
            <RefreshCw aria-hidden className="size-4" />
            {t('audit.error.retry')}
          </Button>
        </Callout>
      </div>
    )
  }

  if (!workspaces) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('audit.title')} subtitle={t('audit.subtitle')} />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('audit.title')}
        subtitle={t('audit.subtitle')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canReadAll === null || !viewerId ? null : canReadAll ? (
              <>
                <Button variant="ghost" className="gap-2" onClick={() => void runExport('csv')}>
                  <Download aria-hidden className="size-4" />
                  {t('audit.export.csv')}
                </Button>
                <Button variant="ghost" className="gap-2" onClick={() => void runExport('json')}>
                  <Download aria-hidden className="size-4" />
                  {t('audit.export.json')}
                </Button>
              </>
            ) : (
              <span className="text-xs text-faint">{t('audit.export.refused')}</span>
            )}
          </div>
        }
      />

      {exportFailed ? (
        <Callout tone="danger">
          <p role="alert">{t('audit.export.failed')}</p>
        </Callout>
      ) : null}

      <GlassPanel
        as="section"
        radius={24}
        className="p-4 sm:p-5"
        aria-label={t('audit.pick.workspace')}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="label block">{t('audit.pick.workspace')}</span>
            <select
              className="input w-full"
              value={workspaceId}
              onChange={(e) => setWorkspaceId(e.target.value)}
            >
              {workspaces.length === 0 && <option value="">{t('audit.empty.none')}</option>}
              {workspaces.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="label block">{t('audit.pick.viewer')}</span>
            <select
              className="input w-full"
              value={viewerId}
              onChange={(e) => setViewerId(e.target.value)}
              aria-describedby="audit-viewer-hint"
            >
              {(members ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName || m.email || m.id}
                </option>
              ))}
            </select>
            <span id="audit-viewer-hint" className="block text-xs text-faint">
              {t('audit.pick.viewerHint')}
            </span>
          </label>
        </div>

        {membersFailed && (
          <div className="mt-4">
            <Callout tone="danger" title={t('audit.error.title')}>
              <p>{t('audit.error.body')}</p>
              <Button
                variant="ghost"
                onClick={() => setMembersAttempt((n) => n + 1)}
                className="mt-2 gap-2"
              >
                <RefreshCw aria-hidden className="size-4" />
                {t('audit.error.retry')}
              </Button>
            </Callout>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            aria-controls="audit-filters"
            className="gap-2"
          >
            <SlidersHorizontal aria-hidden className="size-4" />
            {t('audit.filter.heading')}
          </Button>
          {filtersActive && (
            <Button
              variant="ghost"
              onClick={() => {
                const next = { ...EMPTY_AUDIT_FILTER, ...defaultRange(Date.now(), RETENTION_DAYS) }
                setDraft(next)
                setFilter(next)
              }}
            >
              {t('audit.filter.clear')}
            </Button>
          )}
          <span className="text-xs text-faint">{t('audit.export.hint')}</span>
        </div>

        {showFilters && (
          <div
            id="audit-filters"
            className="mt-4 space-y-4 border-t border-neutral-200 dark:border-white/10 pt-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label={t('audit.filter.from')}
                type="datetime-local"
                value={draft.from}
                onChange={(e) => setDraft({ ...draft, from: e.target.value })}
              />
              <TextField
                label={t('audit.filter.to')}
                type="datetime-local"
                value={draft.to}
                onChange={(e) => setDraft({ ...draft, to: e.target.value })}
              />
            </div>
            <TextField
              label={t('audit.filter.target')}
              hint={t('audit.filter.targetHint')}
              value={draft.target}
              onChange={(e) => setDraft({ ...draft, target: e.target.value })}
            />
            <fieldset className="space-y-2">
              <legend className="label">{t('audit.filter.actions')}</legend>
              <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">
                {AUDIT_ACTION_CHOICES.map((action) => {
                  const on = draft.actions.includes(action)
                  return (
                    <button
                      key={action}
                      type="button"
                      aria-pressed={on}
                      onClick={() =>
                        setDraft({ ...draft, actions: toggleValue(draft.actions, action) })
                      }
                      className={
                        on
                          ? 'rounded-full bg-hub-accent px-3 py-1 text-xs text-ac-text'
                          : 'rounded-full border border-neutral-200 dark:border-white/15 px-3 py-1 text-xs text-faint hover:text-body'
                      }
                    >
                      {action}
                    </button>
                  )
                })}
              </div>
            </fieldset>
            <div className="flex justify-end">
              <Button onClick={() => setFilter(draft)}>{t('audit.filter.apply')}</Button>
            </div>
          </div>
        )}
      </GlassPanel>

      {canReadAll === true && workspaceId && viewerId && (
        <AuditIntegrityPanel
          workspaceId={workspaceId}
          viewerId={viewerId}
          filter={filter}
          onApply={(f) => {
            const next = {
              ...EMPTY_AUDIT_FILTER,
              ...defaultRange(Date.now(), RETENTION_DAYS),
              ...f,
            }
            setDraft(next)
            setFilter(next)
          }}
        />
      )}

      {clamped && <Callout tone="neutral">{t('audit.clamped')}</Callout>}
      {truncated && <Callout tone="warning">{t('audit.truncated')}</Callout>}

      <section aria-busy={loading} aria-live="polite" className="space-y-4">
        {loading && rows.length === 0 ? (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : failed ? (
          <Callout tone="danger" title={t('audit.error.title')}>
            <p>{t('audit.error.body')}</p>
            <Button variant="ghost" onClick={() => void load('first')} className="mt-2 gap-2">
              <RefreshCw aria-hidden className="size-4" />
              {t('audit.error.retry')}
            </Button>
          </Callout>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<ScrollText aria-hidden className="size-6" />}
            title={t(emptyMessageKey(empty, canReadAll !== false, filtersActive))}
            action={
              filtersActive && canReadAll !== false ? (
                <Button
                  variant="ghost"
                  onClick={() => {
                    const next = {
                      ...EMPTY_AUDIT_FILTER,
                      ...defaultRange(Date.now(), RETENTION_DAYS),
                    }
                    setDraft(next)
                    setFilter(next)
                  }}
                >
                  {t('audit.filter.clear')}
                </Button>
              ) : undefined
            }
          >
            {t(
              emptyMessageKey(empty, canReadAll !== false, filtersActive).replace(
                /\.(none|filtered|guest)$/,
                '.$1Body',
              ),
            )}
          </EmptyState>
        ) : (
          <>
            <p className="text-xs text-faint">
              {pager.canLoadMore
                ? t('audit.countMore', { n: rows.length ?? 0 })
                : t('audit.count', { n: rows.length })}
            </p>
            <div className="space-y-6">
              {grouped.map((group) => (
                <div key={group.day} className="space-y-2">
                  <h2 className="text-xs font-medium uppercase tracking-wide text-faint">
                    {dayLabel(group.day)}
                  </h2>
                  <ol className="space-y-2">
                    {group.rows.map((row) => {
                      const { area, verb } = actionParts(row.action)
                      const delta = valueDelta(row)
                      return (
                        <GlassPanel as="li" key={row.id} radius={16} className="p-3 sm:p-4">
                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                            <time
                              className="text-xs tabular-nums text-faint"
                              dateTime={row.at}
                              title={row.at}
                            >
                              {timeFormat.format(new Date(row.at))}
                            </time>
                            <span className="text-sm">
                              <span className="font-medium">{verb}</span>{' '}
                              <span className="text-faint">{area}</span>
                            </span>
                            <span className="truncate font-mono text-xs text-faint">
                              {row.target}
                            </span>
                            {row.targetTitle && (
                              <span className="truncate text-xs text-faint">
                                {t('auditTrail.target.deleted', { title: row.targetTitle })}
                              </span>
                            )}
                            <span className="text-xs text-faint">
                              {t('audit.row.actor', { actor: memberLabel(row.actor) })}
                              {row.actorType && row.actorType !== 'principal' && (
                                <> ({t(`auditTrail.actor.${row.actorType}`)})</>
                              )}
                            </span>
                            {row.surface && row.surface !== 'web' && (
                              <span className="text-xs text-faint">
                                {t('auditTrail.surface.label', { surface: row.surface })}
                              </span>
                            )}
                          </div>
                          {(delta.before || delta.after) && (
                            <p className="mt-1 flex flex-wrap items-center gap-2 font-mono text-11 text-faint">
                              <span>
                                {t('audit.row.before')}: {delta.before ?? t('audit.row.noValue')}
                              </span>
                              <span aria-hidden>→</span>
                              <span>
                                {t('audit.row.after')}: {delta.after ?? t('audit.row.noValue')}
                              </span>
                            </p>
                          )}
                        </GlassPanel>
                      )
                    })}
                  </ol>
                </div>
              ))}
            </div>
            {pager.canLoadMore && (
              <div className="flex justify-center">
                <Button
                  variant="ghost"
                  onClick={() => void load('more')}
                  disabled={loadingMore}
                  aria-busy={loadingMore}
                >
                  {t('audit.loadMore')}
                </Button>
              </div>
            )}
          </>
        )}
      </section>

      <p className="text-xs text-faint">{t('audit.scope.note')}</p>
    </div>
  )
}
