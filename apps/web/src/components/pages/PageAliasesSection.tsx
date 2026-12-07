'use client'

/**
 * The other names a page answers to (KNW-282), inside the page workspace where a person is when
 * they want to give one. Self-contained on purpose: it fetches its own rows and owns its own
 * requests, so mounting it is one element and no shared state moves.
 *
 * The rules are the handler's and core/links/aliases.ts: at most 20 names, no clash with another
 * page's title or another page's alias, and a refusal names the page that owns the name.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { apiGet, apiSend } from '@/lib/transport'
import { currentAppLocale } from '@/lib/app-locale'
import { AliasesPanel, type AliasRow } from './AliasesPanel'
import { ALIAS_STRINGS, aliasFill, refusalText, type AliasLocale } from './aliases-strings'

interface AliasBody {
  aliases: AliasRow[]
  limit: number
}

interface RemovalBody {
  removed: boolean
  keptLinks: number
  pendingTargets: string[]
}

interface Refusal {
  code?: string
  detail?: { owner?: { title?: string } | null }
}

export interface PageAliasesSectionProps {
  workspaceId: string
  pageId: string
  canEdit: boolean
}

export function PageAliasesSection({ workspaceId, pageId, canEdit }: PageAliasesSectionProps) {
  const locale: AliasLocale = currentAppLocale() === 'ar' ? 'ar' : 'en'
  const s = ALIAS_STRINGS[locale]
  const [aliases, setAliases] = useState<AliasRow[]>([])
  const [limit, setLimit] = useState(20)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const base = `/api/pages/${encodeURIComponent(pageId)}/aliases?workspaceId=${encodeURIComponent(workspaceId)}`

  // `afterWrite` marks the read that shows a write that already landed: its failure is a stale list,
  // not a failed action, and it must not say the action failed while the notice says it worked.
  const load = useCallback(async (afterWrite = false) => {
    try {
      const body = await apiGet<AliasBody>(base)
      setAliases(body.aliases)
      setLimit(body.limit)
    } catch {
      setProblem(afterWrite ? s.refreshFailed : s.failed)
    }
  }, [base, s])

  useEffect(() => {
    setNotice(null)
    setProblem(null)
    void load()
  }, [load])

  const add = useCallback(
    async (alias: string) => {
      setBusy(true)
      setProblem(null)
      setNotice(null)
      try {
        await apiSend<{ alias: string }>(base, 'POST', { alias })
        setNotice(s.added)
        await load(true)
      } catch (error) {
        const refusal = error as Refusal
        if (refusal.code)
          setProblem(refusalText(locale, refusal.code, refusal.detail?.owner?.title))
        else setProblem(s.failed)
      } finally {
        setBusy(false)
      }
    },
    [base, load, locale, s],
  )

  const remove = useCallback(
    async (alias: string) => {
      setBusy(true)
      setProblem(null)
      setNotice(null)
      try {
        const body = await apiSend<RemovalBody>(
          `${base}&alias=${encodeURIComponent(alias)}`,
          'DELETE',
        )
        setNotice(
          body.pendingTargets.length === 0
            ? s.removed
            : `${s.removed} ${aliasFill(s.pending, { n: body.pendingTargets.length })}`,
        )
        await load(true)
      } catch {
        setProblem(s.failed)
      } finally {
        setBusy(false)
      }
    },
    [base, load, s],
  )

  return (
    <div className="mt-6 border-t pt-4">
      <AliasesPanel
        locale={locale}
        aliases={aliases}
        limit={limit}
        busy={busy || !canEdit}
        notice={notice}
        problem={problem}
        onAdd={(alias) => void add(alias)}
        onRemove={(alias) => void remove(alias)}
      />
    </div>
  )
}
