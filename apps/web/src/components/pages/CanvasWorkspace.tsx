'use client'
/**
 * JSON Canvas editor. A canvas is a set of cards (text, page, file, link, group) and edges.
 * Page cards embed a page: they show its title and the start of its Markdown, and open the
 * page on click. All edits go through the pure functions in core `canvas-ops`, so the model
 * rules (limits, duplicate edges, group dragging) live in one tested place; this component
 * only turns pointer input into calls and draws the result.
 *
 * Keyboard: a selected card moves with the arrow keys (Shift for a larger step), Delete
 * removes it. "Connect" takes the selected card, then the next card you pick.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Page } from '@learning-hub/core/pages/index'
import {
  addCard,
  anchorPoint,
  arrowHeadPoints,
  canvasBounds,
  canvasCssColor,
  CANVAS_PRESET_COLORS,
  clampZoom,
  connectCards,
  duplicateCard,
  edgeArrows,
  edgeMidpoint,
  edgePath,
  fitZoom,
  moveCard,
  newCanvasId,
  removeCard,
  removeEdge,
  resizeCard,
  setCardColor,
  setCardText,
  setEdgeArrow,
  setEdgeColor,
  setEdgeLabel,
  setGroupLabel,
  type CanvasDoc,
  type CanvasNode,
} from '@learning-hub/core/vault/index'
import { useConfirm } from '@/components/ui/use-confirm'
import { readDeviceStorage } from '@/lib/device-storage'
import { pagesRequest } from '@/lib/pages-api'
import {
  createCanvas,
  deleteCanvas,
  downloadCanvas,
  getCanvas,
  importCanvas,
  listCanvases,
  listFiles,
  saveCanvas,
  type VaultCanvas,
  type VaultFile,
} from '@/lib/vault-api'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'

const btn = 'min-h-11 rounded-lg border border-neutral-300 px-3 py-2 dark:border-neutral-600'
const field =
  'min-h-11 min-w-0 rounded-lg border border-neutral-300 bg-transparent px-2 dark:border-neutral-600'

type T = (key: string, params?: Record<string, string | number>) => string

export function CanvasWorkspace() {
  const { ask, confirmDialog } = useConfirm()
  const { t } = useAppTranslator()
  const [workspaceId, setWorkspaceId] = useState('')
  const [pages, setPages] = useState<Page[]>([])
  const [files, setFiles] = useState<VaultFile[]>([])
  const [list, setList] = useState<VaultCanvas[]>([])
  const [current, setCurrent] = useState<VaultCanvas | null>(null)
  const [doc, setDoc] = useState<CanvasDoc>({ nodes: [], edges: [] })
  const [dirty, setDirty] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [connecting, setConnecting] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null)
  const [pagePick, setPagePick] = useState('')
  const [filePick, setFilePick] = useState('')
  const [linkText, setLinkText] = useState('')
  // Zoom is a CSS scale on the drawing; pointer deltas are divided by it so drags stay 1:1.
  const [zoom, setZoom] = useState(1)
  const surface = useRef<HTMLDivElement | null>(null)
  const drag = useRef<{ id: string; mode: 'move' | 'resize'; x: number; y: number } | null>(null)
  const importInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('workspaceId')
    setWorkspaceId(fromUrl || readDeviceStorage('pages-active-workspace') || '')
  }, [])
  const fail = (e: unknown) =>
    setMsg({ text: e instanceof Error ? e.message : String(e), error: true })
  const reload = useCallback(async () => {
    if (!workspaceId) return
    try {
      const [c, p, f] = await Promise.all([
        listCanvases(workspaceId),
        pagesRequest<{ pages: Page[] }>('pages', workspaceId),
        listFiles(workspaceId),
      ])
      setList(c.canvases)
      setPages(p.pages.filter((x) => x.deletedAt === null))
      setFiles(f.files)
    } catch (e) {
      fail(e)
    }
  }, [workspaceId])
  useEffect(() => {
    void reload()
  }, [reload])

  const pageById = useMemo(() => new Map(pages.map((p) => [p.id, p])), [pages])
  const fileById = useMemo(() => new Map(files.map((f) => [f.id, f])), [files])

  async function open(id: string) {
    if (
      dirty &&
      !(await ask({
        title: t('vault.canvas.discardTitle'),
        confirmLabel: t('vault.canvas.discardConfirm'),
        destructive: true,
      }))
    )
      return
    try {
      const { canvas } = await getCanvas(workspaceId, id)
      setCurrent(canvas)
      setDoc(canvas.doc)
      setDirty(false)
      setSelected(null)
    } catch (e) {
      fail(e)
    }
  }
  const edit = (next: CanvasDoc) => {
    setDoc(next)
    setDirty(true)
  }
  const run = (fn: () => Promise<void>) => fn().catch(fail)
  const create = (layout?: 'tree' | 'grid') =>
    run(async () => {
      const { canvas } = await createCanvas(workspaceId, {
        title: layout
          ? layout === 'tree'
            ? t('vault.canvas.treeTitle')
            : t('vault.canvas.gridTitle')
          : t('vault.canvas.newTitle'),
        layout,
      })
      await reload()
      setCurrent(canvas)
      setDoc(canvas.doc)
      setDirty(false)
    })
  const save = () =>
    run(async () => {
      if (!current) return
      const { canvas } = await saveCanvas(workspaceId, current.id, { title: current.title, doc })
      setCurrent(canvas)
      setDirty(false)
      setMsg({ text: t('vault.canvas.saved') })
      await reload()
    })
  const remove = () =>
    run(async () => {
      if (
        !current ||
        !(await ask({
          title: t('vault.canvas.deleteTitle', { title: current.title }),
          confirmLabel: t('vault.canvas.deleteConfirm'),
          destructive: true,
        }))
      )
        return
      await deleteCanvas(workspaceId, current.id)
      setCurrent(null)
      setDoc({ nodes: [], edges: [] })
      setDirty(false)
      await reload()
    })
  const importFile = (file: File | undefined) =>
    run(async () => {
      if (!file) return
      const { canvas } = await importCanvas(
        workspaceId,
        await file.text(),
        file.name.replace(/\.canvas$/i, ''),
      )
      if (importInput.current) importInput.current.value = ''
      await reload()
      setCurrent(canvas)
      setDoc(canvas.doc)
      setDirty(false)
    })

  // Where new cards land: the middle of what is already drawn, offset so they do not stack.
  const spot = () => {
    const b = canvasBounds(doc)
    return {
      x: b.x + b.width / 2 + doc.nodes.length * 20,
      y: b.y + b.height / 2 + doc.nodes.length * 20,
    }
  }
  const add = (card: Parameters<typeof addCard>[1]) => {
    const { x, y } = spot()
    edit(addCard(doc, card, x, y))
  }

  function onPointerDown(e: React.PointerEvent, n: CanvasNode, mode: 'move' | 'resize') {
    e.stopPropagation()
    if (connecting && connecting !== n.id) {
      edit(connectCards(doc, connecting, n.id))
      setConnecting(null)
      return
    }
    setSelected(n.id)
    drag.current = { id: n.id, mode, x: e.clientX, y: e.clientY }
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current
    if (!d) return
    const dx = (e.clientX - d.x) / zoom
    const dy = (e.clientY - d.y) / zoom
    if (dx === 0 && dy === 0) return
    d.x = e.clientX
    d.y = e.clientY
    const node = doc.nodes.find((n) => n.id === d.id)
    if (!node) return
    edit(
      d.mode === 'move'
        ? moveCard(doc, d.id, dx, dy)
        : resizeCard(doc, d.id, node.width + dx, node.height + dy),
    )
  }
  function onKey(e: React.KeyboardEvent, n: CanvasNode) {
    const step = e.shiftKey ? 50 : 10
    const move: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    if (move[e.key]) {
      e.preventDefault()
      edit(moveCard(doc, n.id, move[e.key][0], move[e.key][1]))
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      if ((e.target as HTMLElement).tagName === 'TEXTAREA') return
      e.preventDefault()
      edit(removeCard(doc, n.id))
      setSelected(null)
    }
  }

  const b = canvasBounds(doc)
  const pad = 80
  const origin = { x: b.x - pad, y: b.y - pad }
  const size = { w: b.width + pad * 2, h: b.height + pad * 2 }
  const nodeById = new Map(doc.nodes.map((n) => [n.id, n]))
  const sel = selected ? nodeById.get(selected) : undefined

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6" data-testid="canvas-workspace">
      <h1 className="mb-3 text-2xl font-semibold">{t('vault.canvases.link')}</h1>
      {!workspaceId ? (
        <p role="status" className="mb-3 text-sm">
          {t('a3.pages.noWorkspace')}
        </p>
      ) : null}
      <p className="mb-3 text-sm">
        <a className="underline" href="/p">
          {t('vault.canvas.back')}
        </a>
      </p>
      {msg && (
        <p
          role={msg.error ? 'alert' : 'status'}
          className={`mb-3 break-words rounded-xl border p-3 text-sm ${msg.error ? 'border-rose-400' : ''}`}
        >
          {msg.text}
        </p>
      )}
      <div className="mb-3 flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={() => void create()}>
          {t('vault.canvas.new')}
        </button>
        <button type="button" className={btn} onClick={() => void create('tree')}>
          {t('vault.canvas.treeLayout')}
        </button>
        <button type="button" className={btn} onClick={() => void create('grid')}>
          {t('vault.canvas.gridLayout')}
        </button>
        <label className={`${btn} cursor-pointer`}>
          {t('vault.canvas.import')}
          <input
            ref={importInput}
            type="file"
            accept=".canvas,application/json"
            className="sr-only"
            onChange={(e) => void importFile(e.target.files?.[0])}
          />
        </label>
        <select
          aria-label={t('vault.canvas.open')}
          className={field}
          value={current?.id ?? ''}
          onChange={(e) => e.target.value && void open(e.target.value)}
        >
          <option value="">{t('vault.canvas.openPlaceholder')}</option>
          {list.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>
      {current && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm">
              {t('vault.canvas.titleLabel')}
              <input
                className={field}
                value={current.title}
                onChange={(e) => {
                  setCurrent({ ...current, title: e.target.value })
                  setDirty(true)
                }}
              />
            </label>
            <button type="button" className={btn} disabled={!dirty} onClick={() => void save()}>
              {t('vault.canvas.save')}
            </button>
            <button
              type="button"
              className={btn}
              onClick={() => run(async () => void (await downloadCanvas(workspaceId, current.id)))}
            >
              {t('vault.canvas.export')}
            </button>
            <button type="button" className={btn} onClick={() => void remove()}>
              {t('vault.canvas.deleteConfirm')}
            </button>
            {dirty && <span className="text-xs">{t('vault.canvas.unsaved')}</span>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={btn}
              onClick={() => add({ type: 'text', text: t('vault.canvas.newNote') })}
            >
              {t('vault.canvas.addText')}
            </button>
            <button
              type="button"
              className={btn}
              onClick={() => add({ type: 'group', label: 'Group' })}
            >
              {t('vault.canvas.addGroup')}
            </button>
            <select
              aria-label={t('vault.canvas.pagePick')}
              className={field}
              value={pagePick}
              onChange={(e) => setPagePick(e.target.value)}
            >
              <option value="">{t('vault.canvas.pageOption')}</option>
              {pages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title || t('vault.untitled')}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={btn}
              disabled={!pagePick}
              onClick={() => add({ type: 'page', pageId: pagePick })}
            >
              {t('vault.canvas.embedPage')}
            </button>
            <select
              aria-label={t('vault.canvas.filePick')}
              className={field}
              value={filePick}
              onChange={(e) => setFilePick(e.target.value)}
            >
              <option value="">{t('vault.canvas.fileOption')}</option>
              {files.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={btn}
              disabled={!filePick}
              onClick={() => add({ type: 'file', fileId: filePick })}
            >
              {t('vault.canvas.embedFile')}
            </button>
            <input
              aria-label={t('vault.canvas.linkLabel')}
              className={field}
              placeholder="https://"
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
            />
            <button
              type="button"
              className={btn}
              disabled={!/^https?:\/\//i.test(linkText)}
              onClick={() => {
                add({ type: 'link', url: linkText })
                setLinkText('')
              }}
            >
              {t('vault.canvas.addLink')}
            </button>
          </div>
          {sel && (
            <div
              className="flex flex-wrap items-center gap-2"
              role="group"
              aria-label={t('vault.canvas.selected')}
            >
              <button type="button" className={btn} onClick={() => setConnecting(sel.id)}>
                {connecting ? t('vault.canvas.connectPick') : t('vault.canvas.connect')}
              </button>
              <button
                type="button"
                className={btn}
                onClick={() => {
                  edit(removeCard(doc, sel.id))
                  setSelected(null)
                }}
              >
                {t('vault.canvas.removeCard')}
              </button>
              <button
                type="button"
                className={btn}
                onClick={() => {
                  const id = newCanvasId()
                  edit(duplicateCard(doc, sel.id, id))
                  setSelected(id)
                }}
              >
                {t('vault.canvas.duplicate')}
              </button>
              <div role="group" aria-label={t('vault.canvas.colorLabel')} className="flex gap-1">
                <button
                  type="button"
                  className={`${btn} text-xs`}
                  aria-pressed={!sel.color}
                  onClick={() => edit(setCardColor(doc, sel.id, undefined))}
                >
                  {t('vault.canvas.color.none')}
                </button>
                {PRESET_KEYS.map(([id, key]) => (
                  <button
                    key={id}
                    type="button"
                    title={t(key)}
                    aria-label={t(key)}
                    aria-pressed={sel.color === id}
                    className={`h-11 w-11 rounded-lg border-2 ${
                      sel.color === id ? 'border-sky-600' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: CANVAS_PRESET_COLORS[id] }}
                    onClick={() => edit(setCardColor(doc, sel.id, id))}
                  />
                ))}
              </div>
              {sel.type === 'group' && (
                <input
                  className={field}
                  aria-label={t('vault.canvas.groupLabel')}
                  value={sel.label ?? ''}
                  onChange={(e) => edit(setGroupLabel(doc, sel.id, e.target.value))}
                />
              )}
              {doc.edges
                .filter((e) => e.fromNode === sel.id || e.toNode === sel.id)
                .map((e) => {
                  const name = nodeTitle(
                    nodeById.get(e.fromNode === sel.id ? e.toNode : e.fromNode),
                    pageById,
                    fileById,
                    t,
                  )
                  return (
                    <span key={e.id} className="flex flex-wrap items-center gap-1">
                      <input
                        className={field}
                        aria-label={t('vault.canvas.edgeLabel', { name })}
                        value={e.label ?? ''}
                        onChange={(ev) => edit(setEdgeLabel(doc, e.id, ev.target.value))}
                      />
                      <select
                        className={field}
                        aria-label={t('vault.canvas.edgeColor', { name })}
                        value={e.color && CANVAS_PRESET_COLORS[e.color] ? e.color : ''}
                        onChange={(ev) => edit(setEdgeColor(doc, e.id, ev.target.value))}
                      >
                        <option value="">{t('vault.canvas.color.none')}</option>
                        {PRESET_KEYS.map(([id, key]) => (
                          <option key={id} value={id}>
                            {t(key)}
                          </option>
                        ))}
                      </select>
                      <label className="flex min-h-11 items-center gap-1 text-xs py-0.5 [@media(pointer:coarse)]:min-h-11">
                        <input
                          type="checkbox"
                          checked={e.fromEnd === 'arrow'}
                          aria-label={t('vault.canvas.edgeStartArrow', { name })}
                          onChange={(ev) =>
                            edit(setEdgeArrow(doc, e.id, 'from', ev.target.checked))
                          }
                        />
                      </label>
                      <label className="flex min-h-11 items-center gap-1 text-xs py-0.5 [@media(pointer:coarse)]:min-h-11">
                        <input
                          type="checkbox"
                          checked={edgeArrows(e).to}
                          aria-label={t('vault.canvas.edgeEndArrow', { name })}
                          onChange={(ev) => edit(setEdgeArrow(doc, e.id, 'to', ev.target.checked))}
                        />
                      </label>
                      <button
                        type="button"
                        className={btn}
                        onClick={() => edit(removeEdge(doc, e.id))}
                      >
                        {t('vault.canvas.removeEdge', { name })}
                      </button>
                    </span>
                  )
                })}
            </div>
          )}
          <div
            className="flex items-center gap-2"
            role="group"
            aria-label={t('vault.canvas.zoomLevel', { percent: Math.round(zoom * 100) })}
          >
            <button type="button" className={btn} onClick={() => setZoom(clampZoom(zoom / 1.25))}>
              {t('vault.canvas.zoomOut')}
            </button>
            <button type="button" className={btn} onClick={() => setZoom(clampZoom(zoom * 1.25))}>
              {t('vault.canvas.zoomIn')}
            </button>
            <button
              type="button"
              className={btn}
              onClick={() =>
                setZoom(
                  fitZoom(
                    b,
                    surface.current?.clientWidth ?? size.w,
                    surface.current?.clientHeight ?? size.h,
                  ),
                )
              }
            >
              {t('vault.canvas.zoomFit')}
            </button>
            <span className="text-xs" data-testid="canvas-zoom">
              {t('vault.canvas.zoomLevel', { percent: Math.round(zoom * 100) })}
            </span>
          </div>
          <div
            ref={surface}
            className="relative max-h-[70vh] overflow-auto rounded-2xl border border-neutral-200 dark:border-neutral-700"
            data-testid="canvas-surface"
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
            onPointerDown={() => setSelected(null)}
          >
            <div style={{ width: size.w * zoom, height: size.h * zoom }}>
              <div
                className="relative origin-top-left"
                style={{ width: size.w, height: size.h, transform: `scale(${zoom})` }}
              >
                <svg
                  className="pointer-events-none absolute inset-0"
                  width={size.w}
                  height={size.h}
                  aria-hidden="true"
                >
                  {doc.edges.map((e) => {
                    const a = nodeById.get(e.fromNode)
                    const c = nodeById.get(e.toNode)
                    if (!a || !c) return null
                    const fs = e.fromSide ?? 'right'
                    const ts = e.toSide ?? 'left'
                    const p1 = anchorPoint(a, fs)
                    const p2 = anchorPoint(c, ts)
                    const d = edgePath(
                      { x: p1.x - origin.x, y: p1.y - origin.y },
                      fs,
                      { x: p2.x - origin.x, y: p2.y - origin.y },
                      ts,
                    )
                    const q1 = { x: p1.x - origin.x, y: p1.y - origin.y }
                    const q2 = { x: p2.x - origin.x, y: p2.y - origin.y }
                    const mid = edgeMidpoint(q1, fs, q2, ts)
                    const arrows = edgeArrows(e)
                    const stroke = canvasCssColor(e.color) ?? 'currentColor'
                    const opacity = e.color ? 1 : 0.6
                    return (
                      <g key={e.id} data-testid="canvas-edge">
                        <path d={d} fill="none" stroke={stroke} strokeWidth={2} opacity={opacity} />
                        {arrows.to && (
                          <polygon
                            points={arrowHeadPoints(q2, ts)}
                            fill={stroke}
                            opacity={opacity}
                          />
                        )}
                        {arrows.from && (
                          <polygon
                            points={arrowHeadPoints(q1, fs)}
                            fill={stroke}
                            opacity={opacity}
                          />
                        )}
                        {e.label && (
                          <text
                            x={mid.x}
                            y={mid.y}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            className="fill-current stroke-white text-xs dark:stroke-neutral-900"
                            strokeWidth={4}
                            paintOrder="stroke"
                          >
                            {e.label}
                          </text>
                        )}
                      </g>
                    )
                  })}
                </svg>
                {doc.nodes.map((n) => (
                  <div
                    key={n.id}
                    role="group"
                    tabIndex={0}
                    aria-label={t('vault.canvas.cardLabel', {
                      type: t(CARD_TYPE_KEYS[n.type]),
                      name: nodeTitle(n, pageById, fileById, t),
                    })}
                    data-testid={`card-${n.type}`}
                    className={`absolute overflow-hidden rounded-xl border bg-white p-2 text-sm text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100 ${
                      selected === n.id
                        ? 'border-2 border-sky-600'
                        : n.type === 'group'
                          ? 'border-dashed border-neutral-400 bg-transparent dark:bg-transparent'
                          : 'border-neutral-300 dark:border-neutral-600'
                    }`}
                    style={{
                      ...(canvasCssColor(n.color) ? { borderColor: canvasCssColor(n.color) } : {}),
                      left: n.x - origin.x,
                      top: n.y - origin.y,
                      width: n.width,
                      height: n.height,
                      touchAction: 'none',
                    }}
                    onPointerDown={(e) => onPointerDown(e, n, 'move')}
                    onKeyDown={(e) => onKey(e, n)}
                    onFocus={() => setSelected(n.id)}
                  >
                    <CardBody
                      n={n}
                      pageById={pageById}
                      fileById={fileById}
                      onText={(text) => edit(setCardText(doc, n.id, text))}
                      t={t}
                    />
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 end-0 h-4 w-4 cursor-nwse-resize rounded-ss bg-neutral-400"
                      onPointerDown={(e) => onPointerDown(e, n, 'resize')}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      {confirmDialog}
    </div>
  )
}

/** Preset color ids with literal catalog keys, so the catalog scan sees each one. */
const PRESET_KEYS: [string, string][] = [
  ['1', 'vault.canvas.color.1'],
  ['2', 'vault.canvas.color.2'],
  ['3', 'vault.canvas.color.3'],
  ['4', 'vault.canvas.color.4'],
  ['5', 'vault.canvas.color.5'],
  ['6', 'vault.canvas.color.6'],
]

/** Literal keys (not built from the type) so the catalog scan sees every one. */
const CARD_TYPE_KEYS: Record<CanvasNode['type'], string> = {
  text: 'vault.canvas.type.text',
  page: 'vault.canvas.type.page',
  file: 'vault.canvas.type.file',
  unresolved: 'vault.canvas.type.unresolved',
  link: 'vault.canvas.type.link',
  group: 'vault.canvas.type.group',
}

function nodeTitle(
  n: CanvasNode | undefined,
  pages: Map<string, Page>,
  files: Map<string, VaultFile>,
  t: T,
): string {
  if (!n) return t('vault.canvas.cardFallback')
  switch (n.type) {
    case 'text':
      return n.text.slice(0, 40) || t('vault.canvas.emptyNote')
    case 'page':
      return pages.get(n.pageId)?.title || t('vault.canvas.missingPage')
    case 'file':
      return files.get(n.fileId)?.name ?? t('vault.canvas.missingFile')
    case 'unresolved':
      return n.path
    case 'link':
      return n.url
    case 'group':
      return n.label ?? t('vault.canvas.type.group')
  }
}

function CardBody({
  n,
  pageById,
  fileById,
  onText,
  t,
}: {
  n: CanvasNode
  pageById: Map<string, Page>
  fileById: Map<string, VaultFile>
  onText: (text: string) => void
  t: T
}) {
  if (n.type === 'text')
    return (
      <textarea
        aria-label={t('vault.canvas.cardText')}
        dir="auto"
        className="h-full w-full resize-none bg-transparent"
        value={n.text}
        onPointerDown={(e) => e.stopPropagation()}
        onChange={(e) => onText(e.target.value)}
      />
    )
  if (n.type === 'page') {
    const p = pageById.get(n.pageId)
    return p ? (
      <a
        className="font-semibold underline"
        href={`/p?pageId=${encodeURIComponent(p.id)}`}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {p.title || t('vault.untitled')}
      </a>
    ) : (
      <span className="text-rose-800 dark:text-rose-200">{t('vault.canvas.pageGone')}</span>
    )
  }
  if (n.type === 'file')
    return (
      <span className="break-all">
        {fileById.get(n.fileId)?.name ?? t('vault.canvas.fileGone')}
      </span>
    )
  if (n.type === 'unresolved')
    return (
      <span className="break-all opacity-70">{t('vault.canvas.notFound', { path: n.path })}</span>
    )
  if (n.type === 'link')
    return (
      <a
        className="break-all underline"
        href={n.url}
        target="_blank"
        rel="noopener noreferrer"
        onPointerDown={(e) => e.stopPropagation()}
      >
        {n.url}
      </a>
    )
  return <span className="font-semibold opacity-80">{n.label ?? ''}</span>
}
