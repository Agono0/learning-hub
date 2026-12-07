/**
 * The page Trash view (PGS-004) renders its words from the catalog, and its Arabic lane has the
 * plural forms Arabic needs for the counts it shows.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { en } from '@learning-hub/core/i18n/catalogs/lanes/p4-page-trash'
import { ar } from '@learning-hub/core/i18n/catalogs/lanes/p4-page-trash.ar'
import PageTrashRoute from '../app/pages/trash/page'

describe('page trash view', () => {
  it('server-renders the title and the open-a-workspace notice without a workspace', () => {
    const html = renderToString(
      React.createElement(
        QueryClientProvider,
        { client: new QueryClient() },
        React.createElement(PageTrashRoute),
      ),
    )
    expect(html).toContain('Trash')
    expect(html).not.toContain('ptrash.')
  })

  it('has an Arabic value for every English key, with six plural forms on each count', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
    for (const key of ['ptrash.pageCount', 'ptrash.daysLeft', 'ptrash.emptyAll.prompt', 'ptrash.restore.summary']) {
      for (const form of ['zero', 'one', 'two', 'few', 'many', 'other'])
        expect(ar[key], `${key} ${form}`).toContain(`${form} {`)
      expect(en[key]).toContain('one {')
    }
  })
})
