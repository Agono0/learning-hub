'use client'
/**
 * Export controls for the vault panel: the layout (folders or flat) and whether to export
 * everything or one page with its descendants. The download itself goes through the same
 * route as before; these two choices only add query parameters.
 *
 * The archive is plain Markdown with no encryption (spec 27.04 ENC-036), so the panel says
 * so above the button: the warning is the feature, not a footnote under it.
 */
import React, { useState } from 'react'
import type { Page } from '@learning-hub/core/pages/index'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { downloadVault } from '@/lib/vault-api'
import { Button, SelectField } from '@/ui'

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
  const layoutText = t(layout === 'flat' ? 'vault.export.flat' : 'vault.export.folders')
  return (
    <div className="space-y-2" data-testid="vault-export">
      {/* A native select clips a long selected option in the narrow column, so the full choice
          is repeated as the hint under it (and as a tooltip). */}
      <SelectField
        label={t('vault.export.layout')}
        title={layoutText}
        hint={layoutText}
        value={layout}
        onChange={(e) => setLayout(e.target.value === 'flat' ? 'flat' : 'folders')}
      >
        <option value="folders">{t('vault.export.folders')}</option>
        <option value="flat">{t('vault.export.flat')}</option>
      </SelectField>
      <SelectField
        label={t('vault.export.links')}
        value={links}
        onChange={(e) => setLinks(e.target.value === 'markdown' ? 'markdown' : 'wikilink')}
      >
        <option value="wikilink">{t('vault.export.linksWiki')}</option>
        <option value="markdown">{t('vault.export.linksMarkdown')}</option>
      </SelectField>
      <SelectField
        label={t('vault.export.scope')}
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
      </SelectField>
      {root && (
        <label className="flex min-h-11 items-center gap-2">
          <input
            type="checkbox"
            className="accent-(--ac-strong)"
            checked={withKids}
            onChange={(e) => setWithKids(e.target.checked)}
          />
          {t('vault.export.withDescendants')}
        </label>
      )}
      {/* ENC-036: the archive is plain Markdown, so the warning is part of the action, not a
          footnote. It sits above the button, so it is read before anything is written. */}
      <p
        role="note"
        className="break-words rounded-lg border border-amber-400 p-2"
        data-testid="vault-export-warning"
      >
        {t('vault.export.plaintextWarning')}
      </p>
      <Button
        variant="secondary"
        className="min-h-11 w-full justify-center"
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
      </Button>
    </div>
  )
}
