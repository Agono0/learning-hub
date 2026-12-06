/**
 * Three real screens for the CSS layering pass: a toolbar, a dialog and a settings panel.
 *
 * The layering fix put every Tailwind utility back in front of unlayered CSS in globals.css, so the
 * question these shots answer is not "does it compile" but "does the utility actually apply, and
 * does the stacking come out where the classes say". Each screen is mounted the way the app mounts
 * it, on a page whose sticky header is the app's own header class (`sticky top-0 z-30`, copied from
 * the phone header), so a dialog's overlay has something real to stack against.
 *
 *   ?screen=toolbar   SearchResultsToolbar, 128 rows, 3 left out
 *   ?screen=dialog    UnsavedNoteDialog open over a card and the sticky header
 *   ?screen=settings  the page-history retention panel, the real HistoryRetentionView
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { createTranslator } from '@learning-hub/core/i18n'
import { SEARCH_EXPORT_FORMATS } from '@learning-hub/core/search/export'
import {
  SearchResultsToolbar,
  type ToolbarTranslate,
} from '@/components/search/SearchResultsToolbar'
import { UnsavedNoteDialog } from '@/components/notes/UnsavedNoteDialog'
import { HistoryRetentionView } from '@/components/settings/HistoryRetentionSection'
import type { HistorySettingsView } from '@/lib/history-settings-api'

const params = new URLSearchParams(window.location.search)
const screen = params.get('screen') ?? 'toolbar'
const translator = createTranslator('en')
const t = translator.t
const toolbarT = t as unknown as ToolbarTranslate

document.body.className =
  'bg-neutral-50 text-neutral-900 antialiased dark:bg-(--hub-bg) dark:text-neutral-100'

const header = (
  <header className="sticky top-0 z-30 flex min-h-14 items-center justify-between border-b border-neutral-200 bg-white/85 px-4 backdrop-blur dark:border-(--hub-border) dark:bg-(--hub-sunken)/85">
    <span className="text-sm font-semibold">Workspace</span>
    <span className="text-xs opacity-70">sticky header, z-30</span>
  </header>
)

const rows = (
  <ul className="mt-4 space-y-2">
    {['Reading list', 'Annotation a11y', 'Bookmark meta', 'Citation'].map((name) => (
      <li
        key={name}
        className="panel rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)"
      >
        <span className="text-sm">{name}</span>
      </li>
    ))}
  </ul>
)

const historyView: HistorySettingsView = {
  policy: { maxAgeDays: 30, maxVersions: 50 },
  usage: { totalBytes: 18_432_000, totalVersions: 412 },
  costs: [
    { maxAgeDays: 7, bytes: 3_100_000, versions: 71 },
    { maxAgeDays: 30, bytes: 9_400_000, versions: 208 },
    { maxAgeDays: 90, bytes: 16_900_000, versions: 389 },
    { maxAgeDays: null, bytes: 18_432_000, versions: 412 },
  ],
  lastPurge: { removedCount: 64, bytesFreed: 2_240_000, createdAt: Date.UTC(2026, 11, 2, 4, 30) },
}

const settings = (
  <div className="panel rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)">
    <HistoryRetentionView
      t={t}
      view={historyView}
      choice={30}
      maxVersions="50"
      busy={false}
      error=""
      notice=""
      confirming={null}
      dirty={false}
      costs={new Map(historyView.costs.map((c) => [String(c.maxAgeDays), c]))}
      onChoose={() => {}}
      onMaxVersions={() => {}}
      onSave={() => {}}
      onConfirm={() => {}}
      onCancel={() => {}}
    />
  </div>
)

const body = (
  <main className="mx-auto max-w-3xl p-6" id={`screen-${screen}`}>
    {screen === 'toolbar' && (
      <div className="panel rounded-2xl border border-neutral-200 dark:border-(--hub-border)">
        <SearchResultsToolbar
          rowCount={128}
          leftOutCount={3}
          format={SEARCH_EXPORT_FORMATS[0]}
          t={toolbarT}
          onExport={() => {}}
          onAsk={() => {}}
        />
        {rows}
      </div>
    )}
    {screen === 'settings' && settings}
    {screen === 'dialog' && rows}
    <UnsavedNoteDialog
      open={screen === 'dialog'}
      saving={false}
      error={null}
      onKeep={() => {}}
      onSave={() => {}}
      onDiscard={() => {}}
    />
  </main>
)

createRoot(document.getElementById('root')!).render(
  <div className="min-h-screen">
    {header}
    {body}
  </div>,
)
