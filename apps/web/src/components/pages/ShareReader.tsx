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
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Callout, EmptyState, Skeleton } from '@/ui'
import { MotionSurface } from '@/motion'
import { HubApiError, apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'

/** What the route returns, and all the reader needs: no blocks, no editor tree, no siblings. */
export interface ShareReaderView {
  title: string
  workspaceName: string
  text: string[]
  direction: 'ltr' | 'rtl'
  role: 'viewer' | 'commenter'
  capabilities: string[]
  /**
   * The page's own blocks, as the link stored them. Optional because a link made before this field
   * existed only carries `text`; the reader falls back to the flattened lines in that case.
   */
  blocks?: unknown[]
}

/** One chip per capability the route says this visitor holds, and what it does not hold yet. */
export function ShareCapabilityBar({
  view,
  t,
}: {
  view: ShareReaderView
  t: Translator
}): React.ReactElement {
  const canComment = view.capabilities.includes('page.comment')
  return (
    <section
      aria-label={t.t('share.reader.caps.title')}
      className="mt-4 rounded-xl bg-neutral-100 p-3 dark:bg-hub-panel-2"
      data-testid="share-capabilities"
    >
      <p className="text-xs font-medium text-tertiary">{t.t('share.reader.caps.title')}</p>
      <ul className="mt-2 flex flex-wrap items-center gap-2">
        <li className="rounded-full bg-neutral-200 px-3 py-1 text-xs text-body dark:bg-neutral-800">
          {t.t('share.reader.caps.read')}
        </li>
        <li
          className="rounded-full bg-neutral-200 px-3 py-1 text-xs text-body dark:bg-neutral-800"
          data-testid={canComment ? 'cap-comment' : 'cap-comment-locked'}
        >
          {canComment ? t.t('share.reader.caps.comment') : t.t('share.reader.caps.commentLocked')}
        </li>
      </ul>
      {view.role === 'commenter' && !canComment ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-md text-sm text-secondary">{t.t('share.reader.commentHint')}</p>
          <a href="/pair" className="btn-secondary">
            {t.t('share.reader.comment')}
          </a>
        </div>
      ) : null}
    </section>
  )
}

/** The text a block carries, whichever field its shape uses. */
function blockText(record: Record<string, unknown>): string {
  for (const value of [record.text, (record.props as Record<string, unknown>)?.text]) {
    if (typeof value === 'string' && value.trim()) return value
  }
  const spans = record.spans
  if (Array.isArray(spans)) {
    const joined = spans
      .map((span) =>
        span && typeof span === 'object' ? String((span as { t?: unknown }).t ?? '') : '',
      )
      .join('')
      .trim()
    if (joined) return joined
  }
  return ''
}

/**
 * The page's blocks, rendered as what they are rather than as a list of lines: a heading is a
 * heading, code keeps its shape, a divider divides. Any type this reader does not know falls back to
 * its text and then to its children, so a new block type shows its words instead of disappearing.
 */
export function ShareBlocks({ blocks }: { blocks: unknown[] }): React.ReactElement | null {
  const nodes: React.ReactNode[] = []
  const walk = (input: unknown, key: string): void => {
    if (typeof input === 'string') {
      if (input.trim()) nodes.push(<p key={key}>{input.trim()}</p>)
      return
    }
    if (Array.isArray(input)) {
      input.forEach((child, index) => walk(child, `${key}-${index}`))
      return
    }
    if (!input || typeof input !== 'object') return
    const record = input as Record<string, unknown>
    const type = String(record.type ?? '')
    const text = blockText(record)
    const props = (record.props ?? {}) as Record<string, unknown>
    switch (type) {
      case 'heading': {
        const level = Math.min(4, Math.max(2, Number(props.level ?? 2)))
        const Tag = `h${level}` as unknown as 'h2'
        if (text)
          nodes.push(
            <Tag
              key={key}
              className={
                level === 2 ? 'text-xl font-semibold text-body' : 'text-lg font-semibold text-body'
              }
            >
              {text}
            </Tag>,
          )
        break
      }
      case 'code':
        if (text)
          nodes.push(
            // A code line is not prose: `dir="ltr"` keeps `2 Fe2+ + Cl2` from being reordered inside
            // an Arabic page, where the bidi algorithm would otherwise move the leading number.
            <pre
              key={key}
              dir="ltr"
              className="overflow-x-auto rounded-lg bg-neutral-100 p-3 text-start text-sm dark:bg-neutral-900"
            >
              <code>{text}</code>
            </pre>,
          )
        break
      case 'quote':
        if (text)
          nodes.push(
            <blockquote key={key} className="border-s-2 border-subtle ps-3 text-secondary">
              {text}
            </blockquote>,
          )
        break
      case 'divider':
        nodes.push(<hr key={key} className="border-subtle" />)
        break
      case 'callout':
        if (text)
          nodes.push(
            <div key={key} className="rounded-xl bg-neutral-100 p-3 dark:bg-hub-panel-2">
              {typeof props.title === 'string' && props.title.trim() ? (
                <p className="text-sm font-medium">{props.title}</p>
              ) : null}
              <p className="text-sm text-secondary">{text}</p>
            </div>,
          )
        break
      default: {
        const items = props.items
        if (Array.isArray(items) && items.length > 0) {
          nodes.push(
            <ul key={key} className="list-disc space-y-1 ps-5">
              {items.map((item, index) => (
                <li key={`${key}-${index}`}>
                  {typeof item === 'string'
                    ? item
                    : blockText((item ?? {}) as Record<string, unknown>)}
                </li>
              ))}
            </ul>,
          )
          break
        }
        if (text) {
          nodes.push(<p key={key}>{text}</p>)
          break
        }
        if (Array.isArray(record.children)) walk(record.children, key)
      }
    }
    if (Array.isArray(record.children) && type !== '') walk(record.children, `${key}-c`)
  }
  walk(blocks, 'b')
  if (nodes.length === 0) return null
  return <div className="space-y-3">{nodes}</div>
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
    <div dir={view.direction} className="mx-auto max-w-2xl px-4 py-10">
      <header className="space-y-2 border-b border-subtle pb-4">
        <p className="text-xs text-tertiary">
          {t.t('share.reader.from', { workspace: view.workspaceName })}
        </p>
        <h1 className="text-2xl font-semibold text-body">{view.title}</h1>
        <p className="text-xs text-tertiary">{t.t('share.reader.onlyRead')}</p>
      </header>
      {view.role === 'commenter' || view.capabilities.length > 0 ? (
        <ShareCapabilityBar view={view} t={t} />
      ) : null}
      <MotionSurface id="pages.share-reader" as="article" className="mt-6 space-y-3">
        {view.blocks && view.blocks.length > 0 ? (
          <ShareBlocks blocks={view.blocks} />
        ) : view.text.length === 0 ? (
          <EmptyState title={t.t('share.reader.empty')} />
        ) : (
          view.text.map((line, index) => (
            <p key={index} className="text-body">
              {line}
            </p>
          ))
        )}
      </MotionSurface>
    </div>
  )
}

/** The one refusal a visitor sees: it never says whether the page exists (rule 5). */
export function ShareReaderMissing({ t }: { t: Translator }): React.ReactElement {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <Callout tone="danger" title={t.t('share.reader.missing')}>
        {t.t('share.reader.missingBody')}
      </Callout>
    </div>
  )
}

export function ShareReader(): React.ReactElement {
  const params = useParams<{ token: string }>()
  const token = String(params?.token ?? '')
  const tr = useAppTranslator()
  const [view, setView] = useState<ShareReaderView | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'missing' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    if (!token) return
    let live = true
    setState('loading')
    apiGet<ShareReaderView>(`/api/share/${encodeURIComponent(token)}`).then(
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
      <div className="mx-auto max-w-2xl px-4 py-16">
        <Callout tone="warning" title={tr.t('share.reader.error')}>
          <Button variant="secondary" className="mt-2" onClick={() => setAttempt((n) => n + 1)}>
            {tr.t('share.reader.retry')}
          </Button>
        </Callout>
      </div>
    )
  if (state === 'loading' || !view)
    return (
      <div className="mx-auto max-w-2xl p-6">
        <Skeleton className="h-64" />
      </div>
    )
  return <ShareReaderPage view={view} t={tr} />
}
