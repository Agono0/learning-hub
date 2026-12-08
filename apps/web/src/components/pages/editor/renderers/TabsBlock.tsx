'use client'

/**
 * Inactive-rendering of a tabs block in the live preview (BLK-062.1, BLK-062.2, BLK-270).
 *
 * ARIA tabs pattern: a tablist of buttons with roving focus, arrow keys, Home and End (the arrows
 * swap in right to left), and one visible panel. The active tab is view state held here, never
 * written into the document. Editing (when the page is not read only): rename a tab inline, where
 * an empty label is refused and the tab bar shakes rather than deleting anything; add a tab up to
 * eight; remove a tab after a confirm that names it, its content moving to the previous tab.
 */
import React, { useEffect, useId, useRef, useState } from 'react'
import {
  TABS_MAX,
  TABS_MIN,
  activeIndex,
  addTab,
  labelAccepted,
  nextTabIndex,
  removeTab,
  renameTab,
  setTabBody,
  tabIds,
} from '@learning-hub/core/blocks/tabs'
import {
  replaceSegmentText,
  splitSegments,
  tabsViewKey,
} from '@learning-hub/core/blocks/live-preview'
import { Markdown } from '@/ui/Markdown'
import { SegmentView } from '../SegmentView'
import { useStoredSetting } from '@/lib/settings-store'
import { useConfirm } from '@/components/ui/use-confirm'
import { Scroller } from '@/ui/Scroller'
import type { BlockRenderProps } from '../contract'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../pages-lane-catalogs'

export const TABS_VIEW_STORAGE_KEY = 'lh.editor.tabs-view'

function readTabOverrides(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(TABS_VIEW_STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {}
  } catch {
    return {}
  }
}

function writeTabOverride(key: string, index: number): void {
  try {
    window.localStorage.setItem(
      TABS_VIEW_STORAGE_KEY,
      JSON.stringify({ ...readTabOverrides(), [key]: index }),
    )
  } catch {
    // Storage can be full or blocked; the tab still switches for this render.
  }
}

export function TabsBlock({
  dir,
  meta,
  source,
  readOnly,
  setSource,
  activate,
  renderers,
}: BlockRenderProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const { ask, confirmDialog } = useConfirm()
  const [requested, setRequested] = useState<number | null>(null)
  const [editing, setEditing] = useState<number | null>(null)
  const [refused, setRefused] = useState(false)
  const instanceId = useId()
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const panels = useRef<(HTMLDivElement | null)[]>([])
  const root = useRef<HTMLDivElement | null>(null)
  const tabs = meta.kind === 'tabs' ? meta.tabs : []
  const active = activeIndex(tabs.length, requested)
  const viewKey = tabsViewKey(tabs.map((tab) => tab.label))

  // BLK-270: the active tab is view state, so it survives a remount the way a toggle's open state
  // does. A stored index that no longer fits the block - a tab was removed - falls back to the
  // first tab rather than pointing at nothing.
  useEffect(() => {
    if (viewKey === '') return
    const stored = readTabOverrides()[viewKey]
    if (
      typeof stored === 'number' &&
      Number.isInteger(stored) &&
      stored >= 0 &&
      stored < tabs.length
    ) {
      setRequested(stored)
    }
  }, [viewKey, tabs.length])

  // Only a reader's own switch is written: the restore above must not echo itself back, or a block
  // that opens on tab 1 would overwrite the remembered tab 3 before it is shown.
  const restored = useRef(false)
  useEffect(() => {
    if (!restored.current) {
      restored.current = true
      return
    }
    if (viewKey !== '') writeTabOverride(viewKey, active)
  }, [active, viewKey])

  // BLK-270 rule 5: the browser's own find must reach a tab that is not showing. A panel hidden
  // with `hidden="until-found"` is skipped on screen and still searched, and the browser fires
  // `beforematch` on it just before revealing it, which is the moment to switch to that tab.
  // React's `hidden` prop renders the plain boolean form of the attribute, so the value is set
  // here. A browser that does not know `until-found` treats the panel as hidden, which is what
  // every panel did before this.
  useEffect(() => {
    for (let i = 0; i < tabs.length; i += 1) {
      const panel = panels.current[i]
      if (!panel) continue
      if (i === active) panel.removeAttribute('hidden')
      else panel.setAttribute('hidden', 'until-found')
    }
  }, [active, tabs.length])

  // `beforematch` does not bubble, so the listener sits on the wrapper in the capture phase and
  // finds the panel among the ones this block drew.
  useEffect(() => {
    const host = root.current
    if (!host) return
    const onBeforeMatch = (event: Event) => {
      const panel = event.target
      const index = panel === null ? -1 : panels.current.indexOf(panel as HTMLDivElement)
      if (index >= 0) setRequested(index)
    }
    host.addEventListener('beforematch', onBeforeMatch, true)
    return () => host.removeEventListener('beforematch', onBeforeMatch, true)
  }, [])

  // The guarantee this block needs is one panel showing, not one event firing. A browser that
  // reveals a panel takes the attribute off it, and that is observable even if `beforematch` never
  // arrives, so a removal the block did not make switches to that panel too. Without this, a
  // reveal with no event would leave two panels open at once.
  useEffect(() => {
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.attributeName !== 'hidden') continue
        const panel = record.target as HTMLDivElement
        if (panel.getAttribute('hidden') !== null) continue
        const index = panels.current.indexOf(panel)
        if (index >= 0) setRequested(index)
      }
    })
    for (let i = 0; i < tabs.length; i += 1) {
      const panel = panels.current[i]
      if (panel) observer.observe(panel, { attributes: true, attributeFilter: ['hidden'] })
    }
    return () => observer.disconnect()
  }, [tabs.length])

  if (meta.kind !== 'tabs') return null
  const blockId = `tabs-${instanceId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const select = (i: number) => {
    setRequested(i)
    buttons.current[i]?.focus()
  }
  const commitLabel = (i: number, value: string) => {
    if (!labelAccepted(value)) {
      setRefused(true)
      return
    }
    setRefused(false)
    setEditing(null)
    setSource?.(renameTab(source, i, value))
  }
  // Removing a tab moves its content into the neighbour, and the document has no undo, so the
  // question comes first - through the app's one confirmation surface, not window.confirm.
  const confirmRemove = async () => {
    const label = tabs[active]?.label ?? ''
    const ok = await ask({
      title: t('editor.render.tabs.removeConfirm', { label }),
      confirmLabel: t('editor.render.tabs.remove', { label }),
      cancelLabel: t('designer.blocks.cancel'),
      destructive: true,
    })
    if (!ok) return
    setSource?.(removeTab(source, active))
    setRequested(Math.max(0, active - 1))
  }
  return (
    <div ref={root} dir={dir} onMouseDown={(e) => e.stopPropagation()}>
      <Scroller
        role="tablist"
        aria-label={t('editor.render.tabs.group', { count: tabs.length })}
        data-refused={refused ? 'true' : undefined}
        className="flex gap-1 border-b border-neutral-300 data-[refused=true]:animate-pulse dark:border-(--hub-border)"
      >
        {tabs.map((tab, i) => {
          const ids = tabIds(blockId, i)
          return editing === i ? (
            <input
              key={i}
              autoFocus
              defaultValue={tab.label}
              aria-label={t('editor.render.tabs.labelField', { n: i + 1 })}
              aria-invalid={refused}
              maxLength={60}
              className="min-w-0 rounded border border-neutral-300 px-2 py-1 text-sm"
              onBlur={() => {
                setEditing(null)
                setRefused(false)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitLabel(i, e.currentTarget.value)
                if (e.key === 'Escape') {
                  setEditing(null)
                  setRefused(false)
                }
              }}
            />
          ) : (
            <button
              key={i}
              ref={(el) => {
                buttons.current[i] = el
              }}
              type="button"
              role="tab"
              id={ids.tab}
              aria-selected={i === active}
              aria-controls={ids.panel}
              tabIndex={i === active ? 0 : -1}
              className={`shrink-0 border-b-2 px-3 py-1 text-sm ${
                i === active
                  ? 'border-indigo-500 font-semibold'
                  : 'border-transparent text-secondary'
              }`}
              onClick={() => select(i)}
              onDoubleClick={() => !readOnly && setEditing(i)}
              onKeyDown={(e) => {
                const next = nextTabIndex(tabs.length, i, e.key, dir)
                if (next !== i || e.key === 'Home' || e.key === 'End') {
                  e.preventDefault()
                  select(next)
                }
                if (e.key === 'F2' && !readOnly) setEditing(i)
              }}
            >
              {tab.label}
            </button>
          )
        })}
        {!readOnly && (
          <>
            <button
              type="button"
              aria-label={t('editor.render.tabs.rename', { label: tabs[active]?.label ?? '' })}
              className="shrink-0 px-2 text-xs text-secondary"
              onClick={() => setEditing(active)}
            >
              {t('editor.render.tabs.renameShort')}
            </button>
            <button
              type="button"
              disabled={tabs.length >= TABS_MAX}
              aria-label={t('editor.render.tabs.add')}
              className="shrink-0 px-2 text-sm disabled:opacity-40"
              onClick={() => {
                setSource?.(addTab(source))
                setRequested(tabs.length)
              }}
            >
              +
            </button>
            <button
              type="button"
              disabled={tabs.length <= TABS_MIN}
              aria-label={t('editor.render.tabs.remove', { label: tabs[active]?.label ?? '' })}
              className="shrink-0 px-2 text-sm disabled:opacity-40"
              onClick={() => void confirmRemove()}
            >
              −
            </button>
          </>
        )}
      </Scroller>
      {refused && (
        <p role="alert" className="mt-1 text-xs text-danger-text">
          {t('editor.render.tabs.labelRequired')}
        </p>
      )}
      {tabs.map((tab, i) => {
        const ids = tabIds(blockId, i)
        return (
          <div
            key={i}
            ref={(el) => {
              panels.current[i] = el
            }}
            role="tabpanel"
            id={ids.panel}
            aria-labelledby={ids.tab}
            hidden={i !== active}
            // An inactive panel is `content-visibility: hidden`, not `display: none`, so its box
            // still lays out: the vertical padding would leave an empty strip under the tab bar for
            // every tab that is not showing.
            className={i === active ? 'py-2 text-sm' : 'text-sm'}
          >
            {tab.body.trim() === '' ? (
              <p className="text-secondary">{t('editor.render.tabs.empty')}</p>
            ) : (
              <div className="space-y-1">
                {/* No renderer map (a print or export caller that never had one) draws the body
                    as Markdown, which is what every caller did before this. A nested block that
                    vanished because the map was missing would be worse than a plain preview. */}
                {renderers === null ? (
                  <Markdown>{tab.body}</Markdown>
                ) : (
                  splitSegments(tab.body).map((segment) => (
                    <SegmentView
                      key={segment.index}
                      segment={segment}
                      dir={dir}
                      renderers={renderers}
                      readOnly
                      placeholder=""
                      taskLabel={t('editor.core.task.toggle')}
                      activate={activate}
                      // The tab body is drawn inactive, so nothing in it edits in place, but a task
                      // checkbox writes: it rewrites that one segment of the tab body and that tab's
                      // lines in the block source, and leaves every other byte alone.
                      taskCheckboxEditable={!readOnly && setSource !== undefined}
                      setText={(next) =>
                        setSource?.(
                          setTabBody(source, i, replaceSegmentText(tab.body, segment.index, next)),
                        )
                      }
                    />
                  ))
                )}
              </div>
            )}
          </div>
        )
      })}
      {confirmDialog}
    </div>
  )
}

export default TabsBlock
