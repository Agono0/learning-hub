'use client'

/**
 * Share several pages at once (section 6 slice U). Pick pages with the checkboxes, pick who may
 * open them and at what level, and one request puts every chosen page's link row in that state.
 * The server plans first (`planBulkShare`): a page the person may not share, a trashed page or a
 * page already in that state is named with its reason instead of failing the batch. Turning on
 * "anyone with the link" for more than one page asks for a confirmation first.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiSend, HubApiError } from '@/lib/transport'
import { pagesRequest, type WorkspaceSummary } from '@/lib/pages-api'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Button, Callout, EmptyState, SelectField, Skeleton } from '@/ui'

interface PageRow {
  id: string
  title: string
  deletedAt: number | null
}

interface BulkShareResponse {
  state: 'off' | 'workspace' | 'anyone'
  level: 'view' | 'comment'
  changed: { pageId: string; title: string; address: string | null }[]
  skipped: { id: string; reason: string }[]
  warningKey: string | null
}

/** Adds the id when it is not in the set and removes it when it is. */
function toggled(selected: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(selected)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  return next
}

export function BulkSharePanel() {
  const { t } = useAppTranslator()
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[] | null>(null)
  const [workspaceId, setWorkspaceId] = useState('')
  const [pages, setPages] = useState<PageRow[] | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [state, setState] = useState<'workspace' | 'anyone' | 'off'>('workspace')
  const [level, setLevel] = useState<'view' | 'comment'>('view')
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  // A message key, not words: the words are looked up at render, so a lane that lands after the
  // failure still shows a sentence and not the key.
  const [error, setError] = useState<
    'bulkShare.loadFailed' | 'bulkShare.needsConfirm' | 'bulkShare.failed' | null
  >(null)
  const [result, setResult] = useState<BulkShareResponse | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const res = await pagesRequest<{ workspaces: WorkspaceSummary[] }>('workspaces')
        if (cancelled) return
        const live = (res.workspaces ?? []).filter((w) => w.deletedAt === null)
        setWorkspaces(live)
        setWorkspaceId(live[0]?.id ?? '')
      } catch {
        if (!cancelled) setError('bulkShare.loadFailed')
      }
    })()
    return () => {
      cancelled = true
    }
    // Mount only: the workspace list is read once, and a later locale change re-renders the labels
    // without refetching. The request helper and the translator are not inputs to this load.
  }, [])

  useEffect(() => {
    if (!workspaceId) return
    let cancelled = false
    setPages(null)
    setSelected(new Set())
    void (async () => {
      try {
        const res = await pagesRequest<{ pages: PageRow[] }>('pages', workspaceId)
        if (!cancelled) setPages((res.pages ?? []).filter((p) => p.deletedAt === null))
      } catch {
        if (!cancelled) setError('bulkShare.loadFailed')
      }
    })()
    return () => {
      cancelled = true
    }
    // The workspace is the only input: the setters are stable and the request helper is imported.
  }, [workspaceId])

  const count = selected.size
  const needsConfirm = state === 'anyone' && count > 1
  const allSelected = pages !== null && pages.length > 0 && count === pages.length

  const submit = useCallback(async () => {
    setBusy(true)
    setError(null)
    setResult(null)
    try {
      const res = await apiSend<BulkShareResponse>(
        `/api/share/bulk?workspaceId=${encodeURIComponent(workspaceId)}`,
        'POST',
        { ids: [...selected], state, level, ...(needsConfirm ? { confirmAnyone: confirm } : {}) },
      )
      setResult(res)
      setSelected(new Set())
      setConfirm(false)
    } catch (err) {
      setError(
        err instanceof HubApiError && err.code === 'confirm'
          ? 'bulkShare.needsConfirm'
          : 'bulkShare.failed',
      )
    } finally {
      setBusy(false)
    }
  }, [workspaceId, selected, state, level, needsConfirm, confirm, t])

  const titles = useMemo(() => new Map((pages ?? []).map((p) => [p.id, p.title])), [pages])

  if (workspaces === null && !error) return <Skeleton className="h-40 w-full" />
  if (workspaces !== null && workspaces.length === 0)
    return <EmptyState title={t('bulkShare.noWorkspace')} />

  return (
    <div className="space-y-4" data-testid="bulk-share">
      {error ? <Callout tone="warning">{t(error)}</Callout> : null}
      {workspaces && workspaces.length > 1 ? (
        <SelectField
          label={t('bulkShare.workspace')}
          value={workspaceId}
          onChange={(e) => setWorkspaceId(e.target.value)}
        >
          {workspaces.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </SelectField>
      ) : null}

      {pages === null ? (
        <Skeleton className="h-32 w-full" />
      ) : pages.length === 0 ? (
        <EmptyState title={t('bulkShare.noPages')} />
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-secondary" aria-live="polite" data-testid="bulk-share-count">
              {t('bulkShare.selected', { count })}
            </p>
            <Button
              variant="ghost"
              onClick={() => setSelected(allSelected ? new Set() : new Set(pages.map((p) => p.id)))}
            >
              {allSelected ? t('bulkShare.clear') : t('bulkShare.selectAll')}
            </Button>
          </div>
          <ul className="space-y-1" aria-label={t('bulkShare.pagesLabel')}>
            {pages.map((page) => (
              <li key={page.id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-2 py-0.5 text-sm hover:bg-neutral-50 dark:hover:bg-(--hub-panel-2) [@media(pointer:coarse)]:min-h-11">
                  <input
                    type="checkbox"
                    className="size-4"
                    checked={selected.has(page.id)}
                    onChange={() => setSelected((prev) => toggled(prev, page.id))}
                  />
                  <span className="min-w-0 flex-1 truncate">
                    {page.title || t('bulkShare.untitled')}
                  </span>
                </label>
              </li>
            ))}
          </ul>

          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              label={t('bulkShare.who')}
              value={state}
              onChange={(e) => {
                setState(e.target.value as 'workspace' | 'anyone' | 'off')
                setConfirm(false)
              }}
            >
              <option value="workspace">{t('bulkShare.who.workspace')}</option>
              <option value="anyone">{t('bulkShare.who.anyone')}</option>
              <option value="off">{t('bulkShare.who.off')}</option>
            </SelectField>
            <SelectField
              label={t('bulkShare.level')}
              value={level}
              onChange={(e) => setLevel(e.target.value as 'view' | 'comment')}
            >
              <option value="view">{t('bulkShare.level.view')}</option>
              <option value="comment">{t('bulkShare.level.comment')}</option>
            </SelectField>
          </div>

          {needsConfirm ? (
            <label className="flex items-start gap-3 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                className="mt-1 size-4"
                checked={confirm}
                onChange={(e) => setConfirm(e.target.checked)}
              />
              <span>{t('bulkShare.confirmAnyone', { count })}</span>
            </label>
          ) : null}

          <Button
            disabled={busy || count === 0 || (needsConfirm && !confirm)}
            onClick={() => void submit()}
          >
            {t('bulkShare.submit', { count })}
          </Button>
        </>
      )}

      {result ? (
        <div className="space-y-2" role="status" data-testid="bulk-share-result">
          <p className="text-sm font-medium">
            {t('bulkShare.done', { count: result.changed.length })}
          </p>
          <ul className="space-y-1 text-sm">
            {result.changed.map((row) => (
              <li key={row.pageId}>
                <span className="font-medium">{row.title || t('bulkShare.untitled')}</span>
                {row.address ? (
                  <span className="text-tertiary">
                    {' '}
                    {t('bulkShare.address', { address: row.address })}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
          {result.skipped.length > 0 ? (
            <div>
              <p className="text-sm font-medium">
                {t('bulkShare.skipped', { count: result.skipped.length })}
              </p>
              <ul className="space-y-1 text-sm text-secondary">
                {result.skipped.map((row) => (
                  <li key={row.id}>
                    {titles.get(row.id) || t('bulkShare.untitled')}:{' '}
                    {t(`bulkShare.reason.${row.reason}`)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
