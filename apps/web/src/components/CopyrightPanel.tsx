'use client'

/**
 * Sharing and copyright (spec SOC-504). The author states that the work is theirs or names a
 * licence, a copyright report names the original work and goes to a person for review, and a
 * takedown hides the item from new downloads while leaving a copy already on someone's device
 * alone. Nothing here claims the app scans for copyrighted material. Logical CSS properties mirror.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface ReportView {
  id: string
  itemId: string
  reporter: string
  originalWork: string
  relationship: string
  body: string | null
  state: 'reported' | 'taken_down' | 'restored'
  authorResponse: string | null
  createdAt: number
}

export interface CopyrightView {
  item: {
    state: 'reported' | 'taken_down' | 'restored' | null
    downloadable: boolean
    licence: string | null
  } | null
  queue: ReportView[] | null
}

/** One plain line for an API refusal. The server names the rule, the panel words it. */
export function copyrightErrorKey(code: unknown): string {
  if (code === 'rights_required') return 'l9.copyright.err.rights'
  if (code === 'original_work_required' || code === 'relationship_required') {
    return 'l9.copyright.err.original'
  }
  if (code === 'already_responded') return 'l9.copyright.err.responded'
  if (code === 'not_author') return 'l9.copyright.err.notAuthor'
  if (code === 'publish_paused') return 'l9.copyright.err.paused'
  return 'l9.copyright.err.generic'
}

export function ReportRow({
  report,
  t,
  onTakedown,
  onRestore,
}: {
  report: ReportView
  t: Translator
  onTakedown: (id: string) => void
  onRestore: (id: string) => void
}) {
  return (
    <li
      className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur transition-colors duration-200"
      data-testid="copyright-row"
    >
      <p className="text-sm font-medium">{report.originalWork}</p>
      <p className="text-xs text-faint">{report.relationship}</p>
      <div className="flex flex-wrap gap-2">
        {report.state !== 'taken_down' ? (
          <Button type="button" onClick={() => onTakedown(report.id)}>
            {t.t('l9.copyright.takeDown')}
          </Button>
        ) : (
          <Button type="button" variant="secondary" onClick={() => onRestore(report.id)}>
            {t.t('l9.copyright.restore')}
          </Button>
        )}
      </div>
    </li>
  )
}

export function CopyrightPanel({
  guildId,
  alias,
  canModerate,
  locale,
}: {
  guildId: number | null
  alias: string
  canModerate: boolean
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [itemId, setItemId] = useState('')
  const [rights, setRights] = useState(false)
  const [licence, setLicence] = useState('')
  const [original, setOriginal] = useState('')
  const [relationship, setRelationship] = useState('')
  const [response, setResponse] = useState('')
  const [view, setView] = useState<CopyrightView | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (guildId === null) return
    try {
      const q = itemId.trim() ? `&itemId=${encodeURIComponent(itemId.trim())}` : ''
      const res = await apiGet<CopyrightView>(`/api/social/copyright?guildId=${guildId}${q}`)
      setView(res)
      setState('ok')
    } catch {
      setState('error')
    }
  }, [guildId, alias, itemId])

  useEffect(() => {
    setState('loading')
    void load()
  }, [load])

  const post = async (body: Record<string, unknown>, done: string) => {
    setBusy(true)
    try {
      await apiSend('/api/social/copyright', 'POST', { ...body })
      setNote(t.t(done))
      await load()
    } catch (err) {
      setNote(t.t(copyrightErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  if (guildId === null) return null
  const takenDown = view?.item?.state === 'taken_down'
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.copyright.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.copyright.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.copyright.loading')}
        </p>
      ) : state === 'error' || view === null ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.copyright.error')}
        </p>
      ) : (
        <>
          <label className="block space-y-1 text-xs text-faint">
            {t.t('l9.copyright.item')}
            <input
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
              className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              autoComplete="off"
            />
          </label>
          {takenDown ? <p className="text-sm text-faint">{t.t('l9.copyright.takenDown')}</p> : null}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void post(
                { action: 'publish', itemId, rightsConfirmed: rights, licence },
                'l9.copyright.published',
              )
            }}
            className="space-y-2"
          >
            <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={rights}
                onChange={(e) => setRights(e.target.checked)}
              />
              {t.t('l9.copyright.rights')}
            </label>
            <label className="block space-y-1 text-xs text-faint">
              {t.t('l9.copyright.licence')}
              <input
                value={licence}
                onChange={(e) => setLicence(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                autoComplete="off"
              />
            </label>
            <Button type="submit" disabled={busy || !itemId.trim() || !rights}>
              {t.t('l9.copyright.publish')}
            </Button>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              void post(
                { action: 'report', guildId, itemId, originalWork: original, relationship },
                'l9.copyright.reported',
              )
            }}
            className="flex flex-wrap items-end gap-2"
          >
            <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
              {t.t('l9.copyright.original')}
              <input
                value={original}
                onChange={(e) => setOriginal(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                autoComplete="off"
              />
            </label>
            <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
              {t.t('l9.copyright.relationship')}
              <input
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                autoComplete="off"
              />
            </label>
            <Button
              type="submit"
              disabled={busy || !itemId.trim() || !original.trim() || !relationship.trim()}
            >
              {t.t('l9.copyright.report')}
            </Button>
          </form>

          {canModerate ? (
            <>
              <h3 className="text-sm font-medium">{t.t('l9.copyright.queue')}</h3>
              {view.queue === null || view.queue.length === 0 ? (
                <p className="text-sm text-faint">{t.t('l9.copyright.queueEmpty')}</p>
              ) : (
                <ul className="space-y-2">
                  {view.queue.map((report) => (
                    <ReportRow
                      key={report.id}
                      report={report}
                      t={t}
                      onTakedown={(id) =>
                        void post({ action: 'takedown', reportId: id }, 'l9.copyright.takenDown')
                      }
                      onRestore={(id) =>
                        void post({ action: 'restore', reportId: id }, 'l9.copyright.restore')
                      }
                    />
                  ))}
                </ul>
              )}
            </>
          ) : null}

          <form
            onSubmit={(e) => {
              e.preventDefault()
              const first = view.queue?.[0]
              if (!first) return
              void post(
                { action: 'respond', reportId: first.id, body: response },
                'l9.copyright.responded',
              )
            }}
            className="flex flex-wrap items-end gap-2"
          >
            <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
              {t.t('l9.copyright.response')}
              <input
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                autoComplete="off"
              />
            </label>
            <Button type="submit" disabled={busy || !response.trim()}>
              {t.t('l9.copyright.respond')}
            </Button>
          </form>
        </>
      )}
    </Panel>
  )
}
