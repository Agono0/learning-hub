'use client'
/**
 * Export controls for the vault panel: the layout (folders or flat) and whether to export
 * everything or one page with its descendants. The download itself goes through the same
 * route as before; these two choices only add query parameters.
 */
import React, { useState } from 'react'
import type { Page } from '@learning-hub/core/pages/index'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { downloadVault } from '@/lib/vault-api'

const btn = 'min-h-11 rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-600'
const field =
  'min-h-11 w-full min-w-0 rounded-lg border border-neutral-300 bg-transparent px-2 dark:border-neutral-600'

export function VaultExportOptions({
  workspaceId,
  pages,
  busy,
  run,
}: {
  workspaceId: string
  pages: Page[]
  busy: boolean
  /** Runs an async action inside the panel's busy and error handling. */
  run: (fn: () => Promise<void>) => Promise<void>
}) {
  const { t } = createTranslator(useStoredSetting<string>('language.locale'))
  const [layout, setLayout] = useState<'folders' | 'flat'>('folders')
  const [links, setLinks] = useState<'wikilink' | 'markdown'>('wikilink')
  const [root, setRoot] = useState('')
  const [withKids, setWithKids] = useState(true)
  return (
    <div className="space-y-2" data-testid="vault-export">
      <label className="grid gap-1">
        {t('vault.export.layout')}
        <select
          aria-label={t('vault.export.layout')}
          className={field}
          value={layout}
          onChange={(e) => setLayout(e.target.value === 'flat' ? 'flat' : 'folders')}
        >
          <option value="folders">{t('vault.export.folders')}</option>
          <option value="flat">{t('vault.export.flat')}</option>
        </select>
      </label>
      <label className="grid gap-1">
        {t('vault.export.links')}
        <select
          aria-label={t('vault.export.links')}
          className={field}
          value={links}
          onChange={(e) => setLinks(e.target.value === 'markdown' ? 'markdown' : 'wikilink')}
        >
          <option value="wikilink">{t('vault.export.linksWiki')}</option>
          <option value="markdown">{t('vault.export.linksMarkdown')}</option>
        </select>
      </label>
      <label className="grid gap-1">
        {t('vault.export.scope')}
        <select
          aria-label={t('vault.export.scope')}
          className={field}
          value={root}
          onChange={(e) => setRoot(e.target.value)}
        >
          <option value="">{t('vault.export.everything')}</option>
          {pages
            .filter((p) => p.workspaceId === workspaceId && p.deletedAt === null)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {t('vault.export.onlyPage', { title: p.title || t('vault.untitled') })}
              </option>
            ))}
        </select>
      </label>
      {root && (
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            checked={withKids}
            onChange={(e) => setWithKids(e.target.checked)}
          />
          {t('vault.export.withDescendants')}
        </label>
      )}
      <button
        type="button"
        className={btn}
        disabled={busy || !workspaceId}
        onClick={() =>
          run(async () => {
            await downloadVault(workspaceId, {
              layout,
              links,
              rootPageId: root || undefined,
              descendants: withKids,
            })
          })
        }
      >
        {t('vault.export.download')}
      </button>
    </div>
  )
}
