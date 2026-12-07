'use client'

/**
 * The index of the pages routes (#2349). `/pages` answered 404: five sub-routes (aliases, canvas,
 * designer, print, trash) sat under a root that did not exist, and nothing in the app linked to
 * them. This is that root - the pages of the workspace the reader is in, searchable, most
 * recently edited first, each row opening the page workspace at that page.
 *
 * It asks the list route the workspace tree already asks (`GET /api/pages`, `?q=` for the search)
 * and adds no query of its own, so the shelf and the tree cannot disagree about which pages exist.
 */
// React in scope for the classic JSX runtime vitest uses.
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { FileText } from 'lucide-react'
import type { Page } from '@learning-hub/core/pages/types'
import { apiGet } from '@/lib/transport'
import { readDeviceStorage } from '@/lib/device-storage'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Callout, EmptyState, PageHeader, Panel, Skeleton, TextField } from '@/ui'
import './pages-lane-catalogs'

/** The workspace this reader is in: the route's own query first, then the one the tree wrote. */
function activeWorkspace(): string {
  if (typeof window === 'undefined') return ''
  return (
    new URLSearchParams(window.location.search).get('workspaceId') ||
    readDeviceStorage('pages-active-workspace') ||
    ''
  )
}

export function PageIndex() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [workspaceId, setWorkspaceId] = useState('')
  const [search, setSearch] = useState('')
  useEffect(() => setWorkspaceId(activeWorkspace()), [])

  const list = useQuery<{ pages: Page[] }>({
    queryKey: ['pages-index', workspaceId, search],
    enabled: workspaceId !== '',
    queryFn: () =>
      apiGet<{ pages: Page[] }>('/api/pages', {
        workspaceId,
        q: search.trim() === '' ? undefined : search.trim(),
      }),
  })
  // The route answers in tree order; a shelf of pages reads newest first.
  const pages = [...(list.data?.pages ?? [])].sort((a, b) => b.updatedAt - a.updatedAt)

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader title={t('pagesWs.index.title')} subtitle={t('pagesWs.index.subtitle')} />
      <Panel className="space-y-4">
        {workspaceId === '' ? (
          <Callout tone="info" title={t('pagesWs.index.title')}>
            {t('pagesWs.index.noWorkspace')}
          </Callout>
        ) : (
          <>
            <TextField
              label={t('pagesWs.index.search')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {list.isPending ? (
              <Skeleton className="h-24 w-full" />
            ) : list.isError ? (
              <Callout tone="danger" title={t('pagesWs.index.failed')}>
                {t('pagesWs.index.failedBody')}
              </Callout>
            ) : pages.length === 0 ? (
              <EmptyState
                icon={<FileText aria-hidden />}
                title={search.trim() === '' ? t('pagesWs.index.empty') : t('pagesWs.index.noMatch')}
                description={
                  search.trim() === ''
                    ? t('pagesWs.index.emptyBody')
                    : t('pagesWs.index.noMatchBody')
                }
              />
            ) : (
              <ul className="flex flex-col gap-1">
                {pages.map((page) => (
                  <li key={page.id}>
                    <Link
                      href={`/p?pageId=${encodeURIComponent(page.id)}`}
                      className="block truncate rounded-md px-2 py-2"
                    >
                      {page.title.trim() === '' ? t('pagesWs.crumbs.untitled') : page.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Panel>
    </div>
  )
}
