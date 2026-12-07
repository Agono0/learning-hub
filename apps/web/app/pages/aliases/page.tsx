'use client'

/**
 * The other names a page answers to (KNW-282, spec 05.15). One screen: choose the page, then add or
 * remove the names people actually type. The rules live in the handler and in
 * `core/links/aliases.ts`; this screen only says what came back.
 *
 * Why a screen of its own: the alias editor belongs in the page workspace, but that file is shared
 * by every lane, so the surface lands here first and moves into the page panel once it is merged.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { currentAppLocale } from '@/lib/app-locale'
import { PageHeader } from '@/ui'
import { AliasesPanel, type AliasRow } from '@/components/pages/AliasesPanel'
import {
  ALIAS_STRINGS,
  aliasFill,
  refusalText,
  type AliasLocale,
} from '@/components/pages/aliases-strings'

interface WorkspaceSummary {
  id: string
  name: string
  deletedAt: number | null
}

interface PageSummary {
  id: string
  title: string
}

interface AliasBody {
  aliases: AliasRow[]
  limit: number
}

interface RemovalBody {
  removed: boolean
  keptLinks: number
  pendingTargets: string[]
}

/** The refusal a handler answers: the core rule's name plus the page that owns a taken name. */
interface Refusal {
  code?: string
  detail?: { owner?: { title?: string } | null }
}

export default function PageAliasesScreen() {
  const locale: AliasLocale = currentAppLocale() === 'ar' ? 'ar' : 'en'
  const s = ALIAS_STRINGS[locale]
  const dir = locale === 'ar' ? 'rtl' : 'ltr'
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([])
  const [workspaceId, setWorkspaceId] = useState<string>('')
  const [pages, setPages] = useState<PageSummary[]>([])
  const [pageId, setPageId] = useState<string>('')
  const [aliases, setAliases] = useState<AliasRow[]>([])
  const [limit, setLimit] = useState(20)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    let live = true
    void apiGet<{ workspaces: WorkspaceSummary[] }>('/api/workspaces')
      .then((body) => {
        if (!live) return
        const open = body.workspaces.filter((w) => w.deletedAt === null)
        setWorkspaces(open)
        setWorkspaceId(open[0]?.id ?? '')
      })
      .catch(() => {
        if (live) setLoadFailed(true)
      })
    return () => {
      live = false
    }
  }, [])

  useEffect(() => {
    if (workspaceId === '') return
    let live = true
    void apiGet<{ pages: PageSummary[] }>(
      `/api/pages?workspaceId=${encodeURIComponent(workspaceId)}`,
    )
      .then((body) => {
        if (!live) return
        setPages(body.pages)
        setPageId(body.pages[0]?.id ?? '')
      })
      .catch(() => {
        if (live) setLoadFailed(true)
      })
    return () => {
      live = false
    }
  }, [workspaceId])

  // `afterWrite` marks the read that shows a write that already landed: its failure is a stale list,
  // not a failed action, and it must not say the action failed while the notice says it worked.
  const loadAliases = useCallback(async (afterWrite = false) => {
    if (workspaceId === '' || pageId === '') return
    try {
      const body = await apiGet<AliasBody>(
        `/api/pages/${encodeURIComponent(pageId)}/aliases?workspaceId=${encodeURIComponent(workspaceId)}`,
      )
      setAliases(body.aliases)
      setLimit(body.limit)
      setLoadFailed(false)
    } catch {
      if (afterWrite) setProblem(s.refreshFailed)
      else setLoadFailed(true)
    }
  }, [pageId, s, workspaceId])

  useEffect(() => {
    setNotice(null)
    setProblem(null)
    void loadAliases()
  }, [loadAliases])

  const add = useCallback(
    async (alias: string) => {
      if (workspaceId === '' || pageId === '') return
      setBusy(true)
      setProblem(null)
      setNotice(null)
      try {
        await apiSend<{ alias: string }>(
          `/api/pages/${encodeURIComponent(pageId)}/aliases?workspaceId=${encodeURIComponent(workspaceId)}`,
          'POST',
          { alias },
        )
        setNotice(s.added)
        await loadAliases(true)
      } catch (error) {
        const refusal = error as Refusal
        if (refusal.code)
          setProblem(refusalText(locale, refusal.code, refusal.detail?.owner?.title))
        else setProblem(s.failed)
      } finally {
        setBusy(false)
      }
    },
    [locale, loadAliases, pageId, s, workspaceId],
  )

  const remove = useCallback(
    async (alias: string) => {
      if (workspaceId === '' || pageId === '') return
      setBusy(true)
      setProblem(null)
      setNotice(null)
      try {
        const body = await apiSend<RemovalBody>(
          `/api/pages/${encodeURIComponent(pageId)}/aliases?workspaceId=${encodeURIComponent(workspaceId)}&alias=${encodeURIComponent(alias)}`,
          'DELETE',
        )
        setNotice(
          body.pendingTargets.length === 0
            ? s.removed
            : `${s.removed} ${aliasFill(s.pending, { n: body.pendingTargets.length })}`,
        )
        await loadAliases(true)
      } catch {
        setProblem(s.failed)
      } finally {
        setBusy(false)
      }
    },
    [loadAliases, pageId, s, workspaceId],
  )

  return (
    <div dir={dir} className="mx-auto w-full max-w-3xl space-y-6 p-4">
      <PageHeader title={s.title} subtitle={s.subtitle} />
      {loadFailed ? (
        <p
          role="alert"
          className="rounded-md border border-danger-strong/40 p-3 text-sm break-words"
        >
          {s.failed}
        </p>
      ) : null}
      {workspaces.length > 1 ? (
        <label className="block space-y-1">
          <span className="text-sm">{s.workspaceLabel}</span>
          <select
            value={workspaceId}
            onChange={(event) => setWorkspaceId(event.target.value)}
            className="w-full rounded-md border px-3 py-2 text-sm"
          >
            {workspaces.map((workspace) => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {pages.length === 0 ? (
        <p className="text-sm text-secondary break-words">{s.noPages}</p>
      ) : (
        <label className="block space-y-1">
          <span className="text-sm">{s.pickPage}</span>
          <select
            value={pageId}
            onChange={(event) => setPageId(event.target.value)}
            className="w-full rounded-md border px-3 py-2 text-sm"
            aria-describedby="alias-page-hint"
          >
            {pages.map((page) => (
              <option key={page.id} value={page.id}>
                {page.title || s.untitled}
              </option>
            ))}
          </select>
          <span id="alias-page-hint" className="block text-xs text-secondary break-words">
            {s.pickPageHint}
          </span>
        </label>
      )}
      {pageId === '' ? null : (
        <AliasesPanel
          locale={locale}
          aliases={aliases}
          limit={limit}
          busy={busy}
          hideHeader
          notice={notice}
          problem={problem}
          onAdd={(alias) => void add(alias)}
          onRemove={(alias) => void remove(alias)}
        />
      )}
    </div>
  )
}
