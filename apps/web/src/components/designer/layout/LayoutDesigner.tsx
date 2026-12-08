'use client'

/**
 * The layout designer (spec 06.01 DSG-001..DSG-008 plus the settings, accessibility, preview, print
 * and safe-mode panels). It is not the design-system editor at `/design`: that one edits colour and
 * type tokens, this one edits a layout document — which widgets are on the page, what each of their
 * settings say, whether the page passes its accessibility checks, and what it looks like printed.
 *
 * The canvas is deliberately plain: the placements, their titles and the selection. Moving and
 * resizing live in the dashboard customizer, which already owns drag, keyboard edit and undo; this
 * surface is the settings and inspection half, and it writes through the same `/api/layouts`.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import type { LayoutDoc, Placement } from '@learning-hub/core/layout-engine'
import { addPlacement } from '@learning-hub/core/layout-engine'
import type { DesignerLevel } from '@learning-hub/core/designer/levels'
import { useStoredSetting } from '@/lib/settings-store'
import { useDesignerHistory } from '../use-designer-history'
import { SettingsSearch } from '../SettingsSearch'
import { useLayoutEditor } from './use-layout-editor'
import { LoadFailure } from '@/ui/LoadFailure'
import {
  WIDGET_CATALOG,
  WIDGET_CONSTRAINTS,
  WIDGET_SETTINGS,
  schemaFor,
  settingEntriesFor,
} from './widget-settings'
import { CatalogPanel } from './panels/catalog-panel'
import { WidgetSettingsHost } from './panels/settings-host-panel'
import { A11yPanel } from './panels/a11y-panel'
import { ValidationPanel } from './panels/validation-panel'
import { PreviewPanel } from './panels/preview-panel'
import { HistoryPanel } from './panels/history-panel'
import { PrintPanel } from './panels/print-panel'
import { SafeModePanel } from './panels/safe-mode-panel'
import { useRouter } from 'next/navigation'
import { useReducedMotion } from '@/lib/useReducedMotion'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../designer-lane-catalogs'
import { GlassPanel } from '@/components/ui/glass-panel'

type Tab = 'catalog' | 'settings' | 'a11y' | 'validation' | 'preview' | 'history' | 'print' | 'safe'

const TABS: readonly Tab[] = [
  'catalog',
  'settings',
  'a11y',
  'validation',
  'preview',
  'history',
  'print',
  'safe',
]

const TITLES: Readonly<Record<string, string>> = Object.fromEntries(
  WIDGET_CATALOG.map((entry) => [entry.id, entry.title]),
)

const MIGRATIONS = {
  widget: 'layout',
  current: 2,
  migrations: { 1: (config: Record<string, unknown>) => ({ ...config, configVersion: 2 }) },
} as const

export function LayoutDesigner({ layoutId }: { layoutId: string | null }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const {
    layouts,
    doc,
    updatedAt,
    loading,
    error,
    saving,
    save,
    create,
    listError,
    docError,
    reloadList,
    reloadDoc,
  } = useLayoutEditor(layoutId)
  const [tab, setTab] = useState<Tab>('catalog')
  const [selected, setSelected] = useState<string | null>(null)
  const [level, setLevel] = useState<DesignerLevel>('standard')
  const [online, setOnline] = useState(true)
  const [viewport, setViewport] = useState(1200)
  const history = useDesignerHistory()
  const router = useRouter()
  // The settings panel previews what a widget does under the reader's own motion preference, so it
  // has to be told that preference rather than a constant `false`.
  const reducedMotion = useReducedMotion()

  // Open a layout without being told which one: with no `?id=`, every control below is inert
  // (`addWidget` and `save` both return early on a null doc), so the first saved layout is opened
  // rather than leaving the reader on a page that reads "0 widgets" and cannot do anything.
  useEffect(() => {
    if (layoutId !== null || layouts.length === 0) return
    router.replace(`/design/layouts?id=${encodeURIComponent(layouts[0].id)}`)
  }, [layoutId, layouts, router])

  // What the panels report has to be what the browser knows: the connection and the window.
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    update()
    setViewport(window.innerWidth)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    window.addEventListener('resize', () => setViewport(window.innerWidth))
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])

  const widgets = useMemo(
    () => WIDGET_CATALOG.map((entry) => ({ id: entry.id, title: entry.title })),
    [],
  )
  const entries = useMemo(() => settingEntriesFor(widgets), [widgets])

  const placement = useMemo(
    () => doc?.items.find((item) => item.id === selected) ?? null,
    [doc, selected],
  )

  const updateDoc = useCallback(
    async (next: LayoutDoc) => {
      await save(next)
    },
    [save],
  )

  const withItems = useCallback(
    (items: Placement[]): LayoutDoc | null => (doc ? { ...doc, items } : null),
    [doc],
  )

  const addWidget = useCallback(
    (widgetId: string) => {
      if (!doc) return
      const next = addPlacement(doc, widgetId, { w: 6, h: 6 })
      void updateDoc(next)
    },
    [doc, updateDoc],
  )

  const applyConfig = useCallback(
    (config: Record<string, unknown>) => {
      if (!doc || !placement) return
      const items = doc.items.map((item) => (item.id === placement.id ? { ...item, config } : item))
      const next = withItems(items)
      if (!next) return
      history.save({
        widgetId: placement.id,
        widgetTitle: TITLES[placement.widget] ?? placement.widget,
        before: placement.config,
        after: config,
      })
      void updateDoc(next)
    },
    [doc, placement, history, updateDoc, withItems],
  )

  const selectedForPanel = placement
    ? {
        id: placement.id,
        title: TITLES[placement.widget] ?? placement.widget,
        schema: schemaFor(placement.widget),
        config: placement.config,
      }
    : null

  return (
    <div dir={dir} className="space-y-4">
      <header className="flex flex-wrap items-center gap-2">
        <span className="flex-1 text-xs text-secondary">
          {doc
            ? t('designerPanels.widgets', { count: doc.items.length })
            : t('designerPanels.list.empty')}
        </span>
        <button
          type="button"
          onClick={() => {
            void create(`${t('designerPanels.list.new')} ${layouts.length + 1}`).then((created) => {
              // Creating a layout and staying on the previous one is the empty-state bug: the new
              // row appears in the list and nothing else changes. Open what was just created.
              if (created) router.push(`/design/layouts?id=${encodeURIComponent(created.id)}`)
            })
          }}
          className="inline-flex items-center gap-1 rounded-xl border border-neutral-900/10 px-2.5 py-1 text-xs text-secondary hover:bg-neutral-900/5 focus-visible:ring-2 focus-visible:ring-(--ac-mid) focus-visible:outline-none dark:border-white/10 dark:hover:bg-white/5 h-6 [@media(pointer:coarse)]:min-h-11"
        >
          <Plus aria-hidden className="h-3 w-3" />
          {t('designerPanels.list.new')}
        </button>
        {doc && (
          <button
            type="button"
            onClick={() => void updateDoc(doc)}
            disabled={saving}
            className="rounded-xl bg-neutral-900 px-3 py-1 text-xs text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
          >
            {saving ? t('designerPanels.history.saving') : t('designerPanels.save')}
          </button>
        )}
      </header>

      <SettingsSearch entries={entries} onJump={(match) => setSelected(match.entry.widgetId)} />

      {listError ? (
        <LoadFailure error={listError} what="failure.what.this" onRetry={() => void reloadList()} />
      ) : null}
      {docError ? (
        <LoadFailure error={docError} what="failure.what.this" onRetry={() => void reloadDoc()} />
      ) : null}
      {error && (
        <p dir="auto" role="alert" className="text-xs text-danger-text">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-xs text-secondary">{t('designerPanels.list.empty')}</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <GlassPanel as="section" radius={16} className="p-3">
            <h2 className="text-xs font-medium tracking-wide text-tertiary uppercase">
              {t('designerPanels.list.title')}
            </h2>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {layouts.map((row) => (
                <li key={row.id}>
                  <a
                    href={`/design/layouts?id=${encodeURIComponent(row.id)}`}
                    className={
                      row.id === layoutId
                        ? 'rounded-xl bg-neutral-900/10 px-2 py-0.5 text-xs text-body dark:bg-white/10'
                        : 'rounded-xl px-2 py-0.5 text-xs text-secondary hover:bg-neutral-900/5 dark:hover:bg-white/5'
                    }
                  >
                    {row.name}
                  </a>
                </li>
              ))}
            </ul>

            <ul className="mt-3 flex flex-col gap-1.5">
              {(doc?.items ?? []).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(item.id)}
                    aria-pressed={item.id === selected}
                    className={
                      item.id === selected
                        ? 'w-full rounded-xl border border-neutral-900/20 p-2 text-start text-xs text-body dark:border-white/20'
                        : 'w-full rounded-xl border border-neutral-900/10 p-2 text-start text-xs text-secondary hover:bg-neutral-900/5 dark:border-white/10 dark:hover:bg-white/5'
                    }
                  >
                    {TITLES[item.widget] ?? t('designerPanels.unknownWidget')} · {item.id}
                  </button>
                </li>
              ))}
            </ul>
          </GlassPanel>

          <div className="flex flex-col gap-3">
            <nav className="flex flex-wrap gap-1">
              {TABS.map((candidate) => (
                <button
                  key={candidate}
                  type="button"
                  aria-pressed={candidate === tab}
                  onClick={() => setTab(candidate)}
                  className={
                    candidate === tab
                      ? 'rounded-xl bg-neutral-900/10 px-2.5 py-1 text-xs text-body dark:bg-white/10'
                      : 'rounded-xl px-2.5 py-1 text-xs text-secondary hover:bg-neutral-900/5 dark:hover:bg-white/5'
                  }
                >
                  {t(`designerPanels.tab.${candidate}`)}
                </button>
              ))}
            </nav>

            {tab === 'catalog' && (
              <CatalogPanel
                catalog={WIDGET_CATALOG}
                usage={{ counts: {}, recent: [] }}
                knownWidgets={Object.keys(WIDGET_SETTINGS)}
                plugins={[]}
                signals={{ decks: 0, cards: 0, courses: 0, streakDays: 0 }}
                placements={doc?.items.length ?? 0}
                onAdd={addWidget}
              />
            )}

            {tab === 'settings' && (
              <WidgetSettingsHost
                widget={selectedForPanel}
                level={level}
                reducedMotion={reducedMotion}
                history={{
                  label: history.lastLabel,
                  canUndo: history.canUndo,
                  canRedo: history.canRedo,
                  announcement: history.announcement,
                  onUndo: () => {
                    const restored = history.undo()
                    if (restored) applyConfig(restored)
                  },
                  onRedo: () => {
                    const restored = history.redo()
                    if (restored) applyConfig(restored)
                  },
                }}
                onChange={() => undefined}
                onSave={applyConfig}
                onClose={() => setSelected(null)}
                onLevelChange={setLevel}
              />
            )}

            {tab === 'a11y' && (
              <A11yPanel
                items={doc?.items ?? []}
                titles={TITLES}
                revision={doc?.items.length ?? 0}
              />
            )}

            {tab === 'validation' && (
              <ValidationPanel
                items={doc?.items ?? []}
                registry={WIDGET_CONSTRAINTS}
                usage={{ placements: doc?.items.length ?? 0 }}
                chain={MIGRATIONS}
                selected={selectedForPanel}
                onRepair={(repaired) => {
                  if (!doc) return
                  const byId = new Map(repaired.map((entry) => [entry.id, entry]))
                  const items = doc.items.map((item) => {
                    const fix = byId.get(item.id)
                    if (!fix) return item
                    const box = item.pos.lg ?? { x: fix.x, y: fix.y, w: fix.w, h: fix.h }
                    return {
                      ...item,
                      pos: {
                        ...item.pos,
                        lg: { x: box.x, y: fix.y, w: fix.w, h: fix.h },
                      },
                    }
                  })
                  const next = withItems(items)
                  if (next) void updateDoc(next)
                }}
                onApplyConfig={applyConfig}
              />
            )}

            {tab === 'preview' && (
              <PreviewPanel
                items={doc?.items ?? []}
                width={viewport}
                editorWidth={viewport}
                policy="daily"
                lastFetchedAt={updatedAt ? Date.parse(updatedAt) : null}
                now={Date.now()}
                budget={{ interactiveMs: 200, minFps: 50, maxLongTaskMs: 50 }}
                marks={[]}
              />
            )}

            {tab === 'history' && (
              <HistoryPanel
                history={{
                  label: history.lastLabel,
                  canUndo: history.canUndo,
                  canRedo: history.canRedo,
                  announcement: history.announcement,
                  onUndo: () => {
                    const restored = history.undo()
                    if (restored) applyConfig(restored)
                  },
                  onRedo: () => {
                    const restored = history.redo()
                    if (restored) applyConfig(restored)
                  },
                }}
                online={online}
                queue={[]}
                sending={saving}
                failed={Boolean(error)}
                targetId={layoutId ?? ''}
                onUndoQueuedDelete={() => undefined}
              />
            )}

            {tab === 'print' && (
              <PrintPanel
                items={doc?.items ?? []}
                titles={TITLES}
                layoutName={doc?.name ?? ''}
                date={new Date().toISOString().slice(0, 10)}
              />
            )}

            {tab === 'safe' && (
              <SafeModePanel
                search={typeof window === 'undefined' ? '' : window.location.search}
                unsupportedWidgets={0}
                nonDefaultConfigs={0}
                layoutName={doc?.name ?? ''}
                layoutAccess="edit"
                pageAccess="edit"
                isOwner
                lockedWidgets={[]}
                selectedWidgetId={selected}
                placements={(doc?.items ?? []).map((item) => ({ id: item.id, region: 'grid' }))}
                width={1200}
                surface="course"
                requestedHeader={[]}
              />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
