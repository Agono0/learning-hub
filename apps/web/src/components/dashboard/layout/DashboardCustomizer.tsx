'use client'

/**
 * Customize mode (DSG-003, DSG-004): drag by the grip, resize from the corner, or do all of it from the keyboard
 * (Enter picks up, arrows move, Shift+arrows resize, Enter drops, Esc cancels) with live announcements. A side
 * panel adds and brings back widgets. Undo and redo cover add, remove, move and resize. Nothing saves until
 * "Save"; the draft is kept locally and offered back after a crash. Edit mode shows size cards instead of live
 * widgets so every cell lines up exactly while dragging.
 */
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { ChevronDown, GripVertical, Plus, Redo2, Undo2, Wand2, X } from 'lucide-react'
import { GlassPanel } from '@/components/ui/glass-panel'
import {
  addPlacement,
  applySlots,
  canRedo,
  canUndo,
  commit,
  discard,
  firstFreeSlot,
  GRID_COLUMNS,
  isDirty,
  layoutFor,
  moveSlot,
  placeSlot,
  redo,
  resizeSlot,
  startEdit,
  tidy,
  undo,
  type Breakpoint,
  type Direction,
  type EditSession,
  type LayoutDoc,
  type Slot,
} from '@learning-hub/core/layout-engine'
import { Button, Callout, TextField, useToast } from '@/ui'
import { WIDGET_SIZE, readDraft, writeDraft, type WidgetMeta } from '@/lib/dashboard-layout'
import '../dashboard-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

type T = (key: string, params?: Record<string, string | number>) => string
const ROW_PX = 24
const GAP_PX = 12
const UNIT = ROW_PX + GAP_PX
const ARROWS: Record<string, Direction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
}

export function DashboardCustomizer({
  initial,
  widgets,
  bp,
  rtl,
  t,
  renderPreview,
  onSave,
  onClose,
}: {
  initial: LayoutDoc
  widgets: readonly WidgetMeta[]
  bp: Breakpoint
  rtl: boolean
  t: T
  /**
   * The widget's own body, drawn read-only inside its cell. A cell that showed only a title and a
   * grid size read as a broken widget rather than as a moveable one, so the editor shows what the
   * learner is arranging. The body is inert: the grip, the corner and the keyboard own the cell.
   */
  renderPreview?: (widgetId: string) => React.ReactNode
  onSave: (doc: LayoutDoc) => Promise<void>
  onClose: () => void
}) {
  const { toast } = useToast()
  const [session, setSession] = useState<EditSession>(() => startEdit(initial))
  const [held, setHeld] = useState<{ id: string; slots: Slot[] } | null>(null)
  const [announce, setAnnounce] = useState('')
  const [query, setQuery] = useState('')
  // On a phone the catalog is a disclosure at the top of the editor instead of a column under the
  // whole grid (#2243): one tap opens the widget list where the learner already is, instead of four
  // screens of scrolling past every cell.
  const [catalogOpen, setCatalogOpen] = useState(false)
  const catalogId = useId()
  const [saving, setSaving] = useState(false)
  const [draft, setDraft] = useState<LayoutDoc | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const meta = useMemo(() => new Map(widgets.map((w) => [w.id, w])), [widgets])

  // The editor opens where the learner is looking: on a phone the page above it is taller than the
  // viewport, so a tap that opened it looked like it did nothing.
  useEffect(() => {
    rootRef.current?.scrollIntoView?.({ block: 'start' })
  }, [])

  // The draft is offered once, against the document the editor opened with: `initial` is rebuilt on
  // every parent render, and re-reading localStorage per render would fight the learner's edits.
  const initialRef = useRef(initial)
  useEffect(() => {
    const d = readDraft()
    // A draft belongs to the dashboard it was written on. Offering another dashboard's draft here
    // is how a reader arranging B ended up saving A's document over A.
    if (
      d &&
      d.layoutId === initialRef.current.id &&
      JSON.stringify(d.doc) !== JSON.stringify(initialRef.current)
    ) {
      setDraft(d.doc)
    }
  }, [])

  const doc = session.present
  const visible = doc.items.filter((p) => !p.hidden)
  const slots: Slot[] = held ? held.slots : layoutFor({ ...doc, items: visible }, bp)
  const title = (widget: string) => meta.get(widget)?.title ?? widget
  const titleOf = (id: string) => title(doc.items.find((p) => p.id === id)?.widget ?? id)

  const apply = useCallback((next: LayoutDoc) => {
    setSession((s) => {
      const n = commit(s, next)
      writeDraft(isDirty(n) ? n.present : null)
      return n
    })
  }, [])
  const applyDoc = (nextSlots: Slot[]) => apply(applySlots(doc, bp, nextSlots))

  // ── keyboard ──
  function onKey(e: React.KeyboardEvent, id: string) {
    if (e.target !== e.currentTarget) return
    const heldHere = held?.id === id
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (heldHere) {
        applyDoc(held!.slots)
        setHeld(null)
        setAnnounce(t('designer.layout.dropped', { name: titleOf(id) }))
      } else {
        setHeld({ id, slots })
        setAnnounce(t('designer.layout.picked', { name: titleOf(id) }))
      }
      return
    }
    if (e.key === 'Escape' && heldHere) {
      e.preventDefault()
      setHeld(null)
      setAnnounce(t('designer.layout.cancelled', { name: titleOf(id) }))
      return
    }
    const dir = ARROWS[e.key]
    if (dir && heldHere) {
      e.preventDefault()
      const next = e.shiftKey
        ? resizeSlot(held!.slots, id, dir, undefined, rtl)
        : moveSlot(held!.slots, id, dir, rtl)
      setHeld({ id, slots: next })
      const b = next.find((s) => s.id === id)!.box
      setAnnounce(
        t(e.shiftKey ? 'designer.layout.resized' : 'designer.layout.moved', {
          name: titleOf(id),
          x: b.x + 1,
          y: b.y + 1,
          w: b.w,
          h: b.h,
        }),
      )
    }
  }

  // ── pointer: move by the grip, resize by the corner ──
  function startPointer(e: React.PointerEvent, id: string, mode: 'move' | 'resize') {
    const grid = gridRef.current
    if (!grid) return
    e.preventDefault()
    const rect = grid.getBoundingClientRect()
    const colW = (rect.width + GAP_PX) / GRID_COLUMNS
    const start = slots.find((s) => s.id === id)!.box
    const startX = e.clientX
    const startY = e.clientY
    let latest: Slot[] = slots
    const move = (ev: PointerEvent) => {
      const dx = Math.round(((rtl ? -1 : 1) * (ev.clientX - startX)) / colW)
      const dy = Math.round((ev.clientY - startY) / UNIT)
      const box =
        mode === 'move'
          ? { ...start, x: start.x + dx, y: Math.max(0, start.y + dy) }
          : { ...start, w: start.w + dx, h: start.h + dy }
      latest = placeSlot(slots, id, box)
      setHeld({ id, slots: latest })
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      applyDoc(latest)
      setHeld(null)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  // ── catalog ──
  const placedWidgets = new Set(visible.map((p) => p.widget))
  const hiddenIds = doc.items.filter((p) => p.hidden).map((p) => p.widget)
  const q = query.trim().toLowerCase()
  const catalog = widgets.filter(
    (w) =>
      (!placedWidgets.has(w.id) || hiddenIds.includes(w.id)) &&
      (!q || w.title.toLowerCase().includes(q)),
  )
  // An Add that lands below the fold reads as an Add that did nothing: the widget appears wherever
  // the first free slot is, which on a phone can be screens down from the catalog that added it.
  // Bring it into view, and leave focus alone so the catalog stays where the reader left it.
  function reveal(id: string) {
    requestAnimationFrame(() => {
      const cell = gridRef.current?.querySelector<HTMLElement>(`[data-cell="${id}"]`)
      cell?.scrollIntoView?.({ block: 'center' })
    })
  }

  function addWidget(w: WidgetMeta) {
    const hidden = doc.items.find((p) => p.widget === w.id && p.hidden)
    let target: string
    if (hidden) {
      const free = firstFreeSlot(
        layoutFor({ ...doc, items: visible }, bp),
        WIDGET_SIZE[w.span].w,
        WIDGET_SIZE[w.span].h,
      )
      apply({
        ...doc,
        items: doc.items.map((p) =>
          p.id === hidden.id ? { ...p, hidden: false, pos: { ...p.pos, [bp]: free } } : p,
        ),
      })
      target = hidden.id
    } else {
      const next = addPlacement(doc, w.id, WIDGET_SIZE[w.span])
      apply(next)
      target = next.items[next.items.length - 1].id
    }
    setAnnounce(t('designer.layout.added', { name: w.title }))
    reveal(target)
  }
  function hideWidget(id: string) {
    apply({ ...doc, items: doc.items.map((p) => (p.id === id ? { ...p, hidden: true } : p)) })
    setAnnounce(t('designer.layout.removed', { name: titleOf(id) }))
  }

  async function save() {
    // Belt and braces beside the draft check: a document that is not the dashboard being edited is
    // never posted, because the server would write it under its own id.
    if (doc.id !== initialRef.current.id) {
      toast({
        tone: 'danger',
        title: t('designer.layout.saveFailed'),
        description: t('designer.layout.wrongDashboard'),
      })
      return
    }
    setSaving(true)
    try {
      await onSave(doc)
      toast({ tone: 'success', title: t('designer.layout.saved') })
      onClose()
    } catch (e) {
      toast({
        tone: 'danger',
        title: t('designer.layout.saveFailed'),
        description: writeFailureText(e, 'failure.what.change'),
      })
    } finally {
      setSaving(false)
    }
  }
  function cancel() {
    setSession((s) => discard(s))
    writeDraft(null)
    onClose()
  }

  const rows = slots.reduce((m, s) => Math.max(m, s.box.y + s.box.h), 4)

  return (
    <div ref={rootRef} className="space-y-4">
      <GlassPanel
        role="toolbar"
        aria-label={t('designer.layout.toolbar')}
        radius={18}
        className="p-4 flex flex-wrap items-center gap-2"
      >
        <Button
          variant="secondary"
          icon={<Undo2 size={16} aria-hidden />}
          disabled={!canUndo(session)}
          onClick={() => setSession((s) => undo(s))}
        >
          {t('designer.layout.undo')}
        </Button>
        <Button
          variant="secondary"
          icon={<Redo2 size={16} aria-hidden />}
          disabled={!canRedo(session)}
          onClick={() => setSession((s) => redo(s))}
        >
          {t('designer.layout.redo')}
        </Button>
        <Button
          variant="secondary"
          icon={<Wand2 size={16} aria-hidden />}
          onClick={() => applyDoc(tidy(slots))}
        >
          {t('designer.layout.tidy')}
        </Button>
        <span className="ms-auto" />
        <Button variant="ghost" onClick={cancel}>
          {t('designer.layout.discard')}
        </Button>
        <Button loading={saving} disabled={!isDirty(session)} onClick={() => void save()}>
          {t('designer.layout.save')}
        </Button>
      </GlassPanel>

      {draft && (
        <Callout tone="neutral" title={t('designer.layout.draft.title')}>
          <div className="flex flex-wrap items-center gap-2">
            <span>{t('designer.layout.draft.body')}</span>
            <Button
              variant="secondary"
              onClick={() => {
                apply(draft)
                setDraft(null)
              }}
            >
              {t('designer.layout.draft.restore')}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                writeDraft(null)
                setDraft(null)
              }}
            >
              {t('designer.layout.draft.dismiss')}
            </Button>
          </div>
        </Callout>
      )}

      <p className="text-xs text-secondary">{t('designer.layout.help')}</p>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div
          ref={gridRef}
          className="relative rounded-[20px] border border-dashed border-black/10 p-0 dark:border-white/15"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(12, minmax(0, 1fr))',
            gridAutoRows: `${ROW_PX}px`,
            gap: `${GAP_PX}px`,
            minHeight: rows * UNIT,
            backgroundImage: held
              ? 'linear-gradient(to right, rgba(127,127,127,.12) 1px, transparent 1px)'
              : undefined,
            backgroundSize: held ? `calc((100% + ${GAP_PX}px) / 12) 100%` : undefined,
          }}
          data-testid="customizer-grid"
        >
          {slots.map((s) => {
            const p = doc.items.find((i) => i.id === s.id)!
            const isHeld = held?.id === s.id
            return (
              <div
                key={s.id}
                data-cell={s.id}
                tabIndex={0}
                role="button"
                aria-roledescription={t('designer.layout.roledesc')}
                aria-label={t('designer.layout.itemLabel', {
                  name: title(p.widget),
                  x: s.box.x + 1,
                  y: s.box.y + 1,
                  w: s.box.w,
                  h: s.box.h,
                })}
                aria-pressed={isHeld}
                onKeyDown={(e) => onKey(e, s.id)}
                className={`panel relative flex min-w-0 flex-col justify-between overflow-hidden p-3 outline-offset-2 transition-shadow focus-visible:outline-2 ${isHeld ? 'ring-2 ring-indigo-500' : ''}`}
                style={{
                  gridColumn: `${s.box.x + 1} / span ${s.box.w}`,
                  gridRow: `${s.box.y + 1} / span ${s.box.h}`,
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className="flex min-w-0 items-center gap-1.5 text-sm font-semibold"
                    dir="auto"
                  >
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={t('designer.layout.grip', { name: title(p.widget) })}
                      onPointerDown={(e) => startPointer(e, s.id, 'move')}
                      className="cursor-grab touch-none rounded-md p-1 text-secondary hover:bg-black/5 dark:hover:bg-white/10 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                    >
                      <GripVertical size={16} aria-hidden />
                    </button>
                    <span className="truncate">{title(p.widget)}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => hideWidget(s.id)}
                    aria-label={t('designer.layout.remove', { name: title(p.widget) })}
                    className="rounded-md p-1 text-secondary hover:bg-black/5 dark:hover:bg-white/10 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                  >
                    <X size={16} aria-hidden />
                  </button>
                </div>
                {renderPreview ? (
                  <div
                    className="pointer-events-none mt-2 min-h-0 flex-1 select-none overflow-hidden opacity-90"
                    aria-hidden="true"
                    inert
                  >
                    {renderPreview(p.widget)}
                  </div>
                ) : null}
                {/* The grid size is a live readout for the move or resize in progress, not a label
                    every cell wears: digits and a multiplication sign, so no locale needs it. */}
                {isHeld ? (
                  <span
                    className="pointer-events-none absolute bottom-1.5 start-3 rounded-full bg-neutral-900/80 px-2 py-0.5 text-11 font-medium text-white"
                    aria-hidden="true"
                  >
                    {s.box.w} × {s.box.h}
                  </span>
                ) : null}
                <span
                  role="presentation"
                  onPointerDown={(e) => startPointer(e, s.id, 'resize')}
                  className="absolute bottom-0 h-5 w-5 cursor-nwse-resize touch-none end-0 rounded-ee-[16px] border-b-2 border-e-2 border-indigo-500/60"
                />
              </div>
            )
          })}
        </div>

        <GlassPanel
          as="aside"
          aria-label={t('designer.layout.catalog')}
          radius={18}
          className="p-4 order-first space-y-3 lg:order-none"
        >
          <button
            type="button"
            className="flex w-full items-center justify-between gap-2 text-sm font-semibold lg:hidden"
            aria-expanded={catalogOpen}
            aria-controls={catalogId}
            onClick={() => setCatalogOpen((open) => !open)}
          >
            <span>{t('designer.layout.catalog')}</span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 opacity-60 transition-transform ${catalogOpen ? 'rotate-180' : ''}`}
              aria-hidden
            />
          </button>
          <h2 className="hidden text-sm font-semibold lg:block">{t('designer.layout.catalog')}</h2>
          <div id={catalogId} className={`space-y-3 ${catalogOpen ? 'block' : 'hidden'} lg:block`}>
            <TextField
              label={t('designer.layout.search')}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {catalog.length === 0 ? (
              <p className="text-sm text-secondary">{t('designer.layout.catalog.empty')}</p>
            ) : (
              <ul className="space-y-1.5">
                {catalog.map((w) => (
                  <li
                    key={w.id}
                    className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-sm"
                  >
                    <span dir="auto" className="truncate">
                      {w.title}
                    </span>
                    <Button
                      variant="ghost"
                      icon={<Plus size={14} aria-hidden />}
                      onClick={() => addWidget(w)}
                      aria-label={t('designer.layout.add', { name: w.title })}
                    >
                      {t('designer.layout.addShort')}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </GlassPanel>
      </div>
    </div>
  )
}
