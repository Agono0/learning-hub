'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  buildBreadcrumbs,
  type BreadcrumbOptions,
  type Crumb,
  type Page,
} from '@learning-hub/core/pages/index'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'

export interface BreadcrumbsProps {
  pages: readonly Page[]
  pageId: string
  workspaceId: string
  /** Client navigation. The host decides about unsaved-change guards. */
  onOpen: (id: string) => void
  options?: BreadcrumbOptions
}

/**
 * The path from the workspace root to the open page (PGS-080, PGS-816, PGS-817). The rules live in
 * `core/pages/breadcrumbs.ts`. Titles are bidi isolated with dir="auto" and the separators are a CSS
 * mirror, so the path reads from the start side in both directions. Hidden on the phone shell.
 */
export function Breadcrumbs({ pages, pageId, workspaceId, onOpen, options }: BreadcrumbsProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const model = useMemo(
    () => buildBreadcrumbs(new Map(pages.map((p) => [p.id, p])), pageId, workspaceId, options),
    [pages, pageId, workspaceId, options],
  )
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLUListElement>(null)
  useEffect(() => setOpen(false), [pageId])
  useEffect(() => {
    if (!open) return
    menu.current?.querySelector<HTMLElement>('button:not([disabled])')?.focus()
    const close = (e: MouseEvent) => {
      const target = e.target as Node
      if (!menu.current?.contains(target) && !toggle.current?.contains(target)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])
  if (!model) return null
  const word = (c: Crumb) => c.label || t('pagesWs.crumbs.untitled')
  const full = (c: Crumb) => c.title || t('pagesWs.crumbs.untitled')

  function body(c: Crumb) {
    if (c.kind === 'gap')
      return (
        <span aria-label={t('pagesWs.crumbs.gap')} title={t('pagesWs.crumbs.gap')}>
          …
        </span>
      )
    if (c.kind === 'locked')
      return (
        <span aria-label={t('pagesWs.crumbs.locked')} title={t('pagesWs.crumbs.locked')}>
          <span aria-hidden="true">🔒</span>
        </span>
      )
    if (c.kind === 'shared')
      return (
        <span title={t('pagesWs.crumbs.shared')}>
          <span className="me-1 text-xs opacity-70">{t('pagesWs.crumbs.shared')}</span>
          <bdi>{word(c)}</bdi>
        </span>
      )
    const text = (
      <>
        {c.icon ? <span aria-hidden="true">{c.icon} </span> : null}
        <bdi dir="auto">{word(c)}</bdi>
      </>
    )
    if (c.kind === 'trashed')
      return (
        <span
          className="line-through opacity-60"
          title={t('pagesWs.crumbs.trashed', { title: full(c) })}
          aria-label={t('pagesWs.crumbs.trashed', { title: full(c) })}
        >
          {text}
        </span>
      )
    if (c.kind === 'current')
      return (
        <span
          aria-current="page"
          className="font-medium"
          title={full(c)}
          aria-label={t('pagesWs.crumbs.current', { title: full(c) })}
        >
          {text}
        </span>
      )
    return (
      <button
        type="button"
        className="min-h-11 rounded px-1 underline-offset-2 hover:underline focus-visible:outline-2"
        title={full(c)}
        onClick={() => c.pageId && onOpen(c.pageId)}
      >
        {text}
      </button>
    )
  }

  const items: React.ReactNode[] = []
  model.crumbs.forEach((c, i) => {
    items.push(
      <li key={c.key} className="flex min-w-0 items-center">
        {i > 0 && (
          <span aria-hidden="true" className="mx-1 opacity-50 rtl:-scale-x-100">
            ›
          </span>
        )}
        <span className="min-w-0 truncate">{body(c)}</span>
      </li>,
    )
    if (i === 0 && model.overflow.length > 0) {
      items.push(
        <li key="overflow" className="relative flex items-center">
          <span aria-hidden="true" className="mx-1 opacity-50 rtl:-scale-x-100">
            ›
          </span>
          <button
            ref={toggle}
            type="button"
            className="min-h-11 min-w-11 rounded px-2"
            aria-haspopup="true"
            aria-expanded={open}
            aria-label={t('pagesWs.crumbs.overflow', { count: model.overflow.length })}
            onClick={() => setOpen((v) => !v)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false)
            }}
          >
            …
          </button>
          {open && (
            <ul
              ref={menu}
              aria-label={t('pagesWs.crumbs.overflowMenu')}
              className="absolute start-0 top-full z-20 min-w-48 rounded-lg border bg-white p-1 shadow dark:bg-neutral-900"
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault()
                  setOpen(false)
                  toggle.current?.focus()
                }
              }}
            >
              {model.overflow.map((c) => (
                <li key={c.key}>{body(c)}</li>
              ))}
            </ul>
          )}
        </li>,
      )
    }
  })
  return (
    <nav aria-label={t('pagesWs.crumbs.label')} className="hidden text-sm sm:block">
      <ol className="flex min-w-0 flex-wrap items-center">{items}</ol>
    </nav>
  )
}
