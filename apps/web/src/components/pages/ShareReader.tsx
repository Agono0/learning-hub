'use client'

/**
 * /share/:token — the page a share link opens, as a visitor sees it (spec 11 PRM-100).
 *
 * The reader is a reader: no sidebar, no search, no breadcrumb, no editor bundle. It shows the
 * page's own title and text, says which workspace it came from, and states that nothing here is
 * saved (rule 6). A link shared for comments offers one thing the visitor cannot do without an
 * account: a sign-in route, never an anonymous comment box (rule 3).
 *
 * The surface's direction comes from the page's content language, not the visitor's locale, so
 * an Arabic page reads right to left for an English visitor. A dead link is one answer, so the
 * missing state never says whether the page exists (rule 5).
 */
import React, { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { createTranslator, type Translator } from '@learning-hub/core/i18n/index'
import { Button, Callout, EmptyState, Skeleton } from '@/ui'
import { MotionSurface } from '@/motion'
import { HubApiError, apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'

/** What the route returns, and all the reader needs: no blocks, no editor tree, no siblings. */
export interface ShareReaderView {
  title: string
  workspaceName: string
  text: string[]
  direction: 'ltr' | 'rtl'
  role: 'viewer' | 'commenter'
  capabilities: string[]
}

/** The reader without its fetch, so a test renders exactly what a visitor sees. */
export function ShareReaderPage({
  view,
  t,
}: {
  view: ShareReaderView
  t: Translator
}): React.ReactElement {
  return (
    <main dir={view.direction} className="mx-auto max-w-2xl px-4 py-10">
      <header className="space-y-2 border-b border-subtle pb-4">
        <p className="text-xs text-tertiary">
          {t.t('share.reader.from', { workspace: view.workspaceName })}
        </p>
        <h1 className="text-2xl font-semibold text-body">{view.title}</h1>
        <p className="text-xs text-tertiary">{t.t('share.reader.onlyRead')}</p>
      </header>
      {view.role === 'commenter' ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-hub-panel-2 p-3">
          <p className="max-w-md text-sm text-secondary">{t.t('share.reader.commentHint')}</p>
          <a href="/pair" className="btn-secondary">
            {t.t('share.reader.comment')}
          </a>
        </div>
      ) : null}
      <MotionSurface id="pages.share-reader" as="article" className="mt-6 space-y-3">
        {view.text.length === 0 ? (
          <EmptyState title={t.t('share.reader.empty')} />
        ) : (
          view.text.map((line, index) => (
            <p key={index} className="text-body">
              {line}
            </p>
          ))
        )}
      </MotionSurface>
    </main>
  )
}

/** The one refusal a visitor sees: it never says whether the page exists (rule 5). */
export function ShareReaderMissing({ t }: { t: Translator }): React.ReactElement {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <Callout tone="danger" title={t.t('share.reader.missing')}>
        {t.t('share.reader.missingBody')}
      </Callout>
    </main>
  )
}

export function ShareReader(): React.ReactElement {
  const params = useParams<{ token: string }>()
  const token = String(params?.token ?? '')
  const tr = createTranslator(useStoredSetting<string>('language.locale'))
  const [view, setView] = useState<ShareReaderView | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'missing' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!token) return
    let live = true
    setState('loading')
    apiGet<ShareReaderView>('/api/share/' + encodeURIComponent(token)).then(
      (data) => {
        if (!live) return
        setView(data)
        setState('ok')
      },
      (err: unknown) => {
        if (!live) return
        // A 404 is the route's one refusal; anything else is the network, which is not the link.
        setState(err instanceof HubApiError && err.status === 404 ? 'missing' : 'error')
      },
    )
    return () => {
      live = false
    }
  }, [token, attempt])

  if (state === 'missing') return <ShareReaderMissing t={tr} />
  if (state === 'error')
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <Callout tone="warning" title={tr.t('share.reader.error')}>
          <Button variant="secondary" className="mt-2" onClick={() => setAttempt((n) => n + 1)}>
            {tr.t('share.reader.retry')}
          </Button>
        </Callout>
      </main>
    )
  if (state === 'loading' || !view)
    return (
      <main className="mx-auto max-w-2xl p-6">
        <Skeleton className="h-64" />
      </main>
    )
  return <ShareReaderPage view={view} t={tr} />
}
