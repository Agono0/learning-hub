'use client'

/**
 * What the pages surfaces draw when no workspace is chosen.
 *
 * Pages live inside a workspace, and the id comes from the URL or device storage. On a fresh
 * browser there is neither, and every surface that returned early on a missing id left its own
 * loading state standing forever - a spinner that never resolves, or an empty list that reads as
 * "this workspace has no pages". A missing workspace is an ordinary condition, not a failure: it
 * wants a way to pick one. Only the read of the list itself can fail, and only that gets the
 * failure notice.
 */
import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { Button, SelectField } from '@/ui'
import './pages-lane-catalogs'

interface WorkspaceRow {
  id: string
  name?: string
}

export function PagesWorkspaceGate({ onChosen }: { onChosen: (id: string) => void }) {
  const { t } = useAppTranslator()
  const [pick, setPick] = useState('')
  const list = useQuery<{ workspaces: WorkspaceRow[] }>({
    queryKey: ['pages-workspace-list'],
    queryFn: () => apiGet('/api/workspaces'),
  })

  if (list.isError) {
    return (
      <LocalizedLoadFailure
        error={list.error}
        what={t('failure.what.workspaces')}
        onRetry={() => void list.refetch()}
      />
    )
  }
  if (list.data === undefined) {
    return (
      <p role="status" className="text-sm">
        {t('blocks.loading')}
      </p>
    )
  }

  const rows = Array.isArray(list.data.workspaces) ? list.data.workspaces : []
  if (rows.length === 0) {
    return (
      <div data-testid="pages-no-workspace" className="space-y-1">
        <p className="text-sm font-medium">{t('pages.workspace.none')}</p>
        <p className="text-xs text-tertiary">{t('pages.workspace.noneYet')}</p>
      </div>
    )
  }

  const chosen = pick || rows[0]?.id || ''
  return (
    <div data-testid="pages-no-workspace" className="space-y-2">
      <p className="text-sm font-medium">{t('pages.workspace.none')}</p>
      <p className="text-xs text-tertiary">{t('pages.workspace.noneHint')}</p>
      <div className="flex flex-wrap items-end gap-2">
        <SelectField
          label={t('pages.workspace.pick')}
          value={chosen}
          onChange={(e) => setPick(e.target.value)}
          data-testid="pages-workspace-select"
        >
          {rows.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name ?? w.id}
            </option>
          ))}
        </SelectField>
        <Button type="button" onClick={() => onChosen(chosen)}>
          {t('pages.workspace.open')}
        </Button>
      </div>
    </div>
  )
}
