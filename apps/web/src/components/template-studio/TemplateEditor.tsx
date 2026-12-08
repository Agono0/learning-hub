'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowDown, ArrowUp, Redo2, Trash2, Undo2 } from 'lucide-react'
import { importDesignTokens } from '@learning-hub/core/template-doc'
import {
  DEVICE_PREVIEW_WIDTHS,
  bindingsBrokenByDelete,
  validateTemplateDocument,
  type BindingProblem,
  type BindingRecord,
  type NodeLock,
  type TemplateDocument,
} from '@learning-hub/core/template-doc'
import type { StoredRelease } from '@learning-hub/core/template-editor'
import {
  CommandError,
  addWidgetNear,
  canRedo,
  canUndo,
  createHistory,
  detachPartNode,
  execute,
  flattenPage,
  makePartNode,
  moveSibling,
  removeMany,
  redo,
  removeNode,
  removeProp,
  checkDrop,
  moveTo,
  searchTree,
  type DropPosition,
  setHidden,
  setActions,
  setLabel,
  setHiddenMany,
  setLock,
  setLockMany,
  setMotion,
  setTokens,
  bindProp,
  copyNodes,
  pasteTransfer,
  unbindProp,
  setProp,
  setTemplateTitle,
  undo,
  type CommandResult,
  type HistoryState,
} from '@learning-hub/core/template-editor'
import {
  ACTIONS,
  DATA_SOURCES,
  DATA_SOURCE_IDS,
  MOTION_MAX_MS,
  MOTION_MIN_MS,
  MOTION_PRESETS,
  WIDGETS,
  activeBreakpointId,
  bindableProps,
  checkWidgetProps,
  getWidget,
  isHiddenAt,
  propValue,
  SAMPLE_PROFILES,
  readNodeActions,
  recordsStudyActivity,
  sampleSource,
  type SampleProfileId,
  widgetKinds,
  type ValueType,
  type WidgetGroup,
  type WidgetProp,
} from '@learning-hub/core/template-runtime'
import { Badge, Button, Callout, IconButton, Panel, SelectField, TextArea, TextField } from '@/ui'
import { Tabs } from '@/ui/Tabs'
import { useReducedMotion } from '@/lib/useReducedMotion'
import { ReleasePanel } from './ReleasePanel'
import { StyleSection } from './StyleSection'
import { TemplateActionHost } from '../template-runtime/TemplateActionHost'
import { TemplateRender } from '../template-runtime/TemplateRender'
import { useWindowedList } from '@/lib/use-windowed-list'
import './template-studio-lane-catalogs'

type Pane = 'structure' | 'preview' | 'settings'
type Size = 'phone' | 'tablet' | 'desktop'
const GROUPS: WidgetGroup[] = ['layout', 'content', 'study', 'progress', 'input']

export interface TemplateEditorProps {
  doc: TemplateDocument
  onChange: (doc: TemplateDocument) => void
  onBack: () => void
  releases?: StoredRelease[]
  onRelease?: (r: StoredRelease) => void
  /** Called with a published release that gained its rights confirmation (VTB-430 rule 5). */
  onReleaseUpdate?: (r: StoredRelease) => void
  onInstall?: (r: StoredRelease) => void
  locale?: string
  /**
   * Open with preview mode already on: the reader sees the page as it renders before they edit it,
   * which is the entry point a draft row's preview action uses (#2584).
   */
  initialPreview?: boolean
  t: (key: string, params?: Record<string, string | number>) => string
  /** Test seam. */
  now?: () => number
}

const choiceLabel = (t: TemplateEditorProps['t'], opt: string) => {
  const key = `template.choice.${opt}`
  const v = t(key)
  return v === key ? opt : v
}

/** Where a copied subtree waits between a copy and a paste, per device (VTB-250). */
export const TRANSFER_KEY = 'learning-hub.template-transfer.v1'

function PropControl({
  name,
  prop,
  value,
  isSet,
  disabled,
  onSet,
  onReset,
  kind,
  t,
  boundType,
  binding,
  onBind,
  onUnbind,
}: {
  name: string
  prop: WidgetProp
  value: unknown
  isSet: boolean
  disabled: boolean
  onSet: (value: unknown) => void
  onReset: () => void
  kind: string
  t: TemplateEditorProps['t']
  /** Declared type when this prop can be bound to a data source (VTB-140). */
  boundType?: ValueType
  /** The binding on this prop, if any. */
  binding?: BindingRecord
  onBind: (sourceId: string) => void
  onUnbind: () => void
}) {
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState(String(value))
  useEffect(() => {
    setDraft((d) => (Number(d) === value && d.trim() !== '' ? d : String(value)))
  }, [value])
  const label = t(prop.labelKey)
  const def = prop.def
  const apply = (v: unknown) => {
    const err = checkWidgetProps(kind, { [name]: v })
    setError(err ? err.replace(/^[^:]+:\s*/, '') : null)
    if (!err) onSet(v)
  }
  // Text props also take number sources: a number renders as its decimal text (VTB-140).
  const sources = boundType
    ? DATA_SOURCE_IDS.filter(
        (id) =>
          (DATA_SOURCES[id].result === boundType ||
            (boundType === 'text' && DATA_SOURCES[id].result === 'number')) &&
          Object.keys(DATA_SOURCES[id].args).length === 0,
      )
    : []
  let control: React.ReactNode
  if (def.type === 'text')
    control = def.multiline ? (
      <TextArea
        label={label}
        dir="auto"
        rows={4}
        value={String(value)}
        disabled={disabled}
        error={error}
        onChange={(e) => apply(e.target.value)}
      />
    ) : (
      <TextField
        label={label}
        dir="auto"
        value={String(value)}
        disabled={disabled}
        error={error}
        onChange={(e) => apply(e.target.value)}
      />
    )
  else if (def.type === 'number')
    control = (
      <TextField
        label={label}
        type="number"
        min={def.min}
        max={def.max}
        step={def.step}
        value={draft}
        disabled={disabled}
        error={error}
        onChange={(e) => {
          setDraft(e.target.value)
          apply(e.target.value.trim() === '' ? Number.NaN : Number(e.target.value))
        }}
      />
    )
  else if (def.type === 'choice')
    control = (
      <SelectField
        label={label}
        value={String(value)}
        disabled={disabled}
        onChange={(e) => apply(e.target.value)}
      >
        {def.options.map((o) => (
          <option key={o} value={o}>
            {choiceLabel(t, o)}
          </option>
        ))}
      </SelectField>
    )
  else
    control = (
      <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
        <input
          type="checkbox"
          checked={value === true}
          disabled={disabled}
          onChange={(e) => apply(e.target.checked)}
        />
        {label}
      </label>
    )
  const sourceId = binding ? (binding.expr as { id?: string } | undefined)?.id : undefined
  const sourceLabel = sourceId ? DATA_SOURCES[sourceId]?.label : undefined
  return (
    <div className="space-y-1">
      {control}
      {boundType && !disabled && (
        <div className="flex flex-wrap items-center gap-2" data-testid="binding-row">
          {binding ? (
            <>
              <span dir="auto" className="text-xs text-secondary">
                {t('template.bind.bound', {
                  source: sourceLabel ?? sourceId ?? '',
                })}
              </span>
              <span dir="auto" className="text-xs text-tertiary">
                {t('template.bind.learner')}
              </span>
              <button
                type="button"
                className="text-xs text-tertiary underline-offset-2 hover:underline"
                onClick={onUnbind}
              >
                {t('template.bind.remove')}
              </button>
            </>
          ) : sources.length > 0 ? (
            <label className="flex items-center gap-1.5 text-xs text-tertiary">
              <span>{t('template.bind.add')}</span>
              <select
                className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-transparent px-1.5 py-0.5 text-xs"
                value=""
                onChange={(e) => {
                  if (e.target.value) onBind(e.target.value)
                }}
              >
                <option value="">{t('template.bind.pick')}</option>
                {sources.map((id) => (
                  <option key={id} value={id}>
                    {DATA_SOURCES[id].label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>
      )}
      {isSet && !disabled && (
        <button
          type="button"
          className="text-xs text-tertiary underline-offset-2 hover:underline"
          onClick={onReset}
        >
          {t('template.inspector.reset')}
        </button>
      )}
    </div>
  )
}

export function TemplateEditor({
  doc,
  onChange,
  onBack,
  t,
  releases = [],
  onRelease,
  onReleaseUpdate,
  onInstall,
  locale,
  initialPreview = false,
  now = Date.now,
}: TemplateEditorProps) {
  const reducedMotion = useReducedMotion()
  const [newAction, setNewAction] = useState<string>('navigate')
  const [newArg, setNewArg] = useState('')
  const [releasing, setReleasing] = useState(false)
  const [state, setState] = useState<HistoryState>(() => createHistory(doc))
  const [selected, setSelected] = useState<string | null>(null)
  const [moreSelected, setMoreSelected] = useState<string[]>([])
  const [size, setSize] = useState<Size>('phone')
  /** Sample learner data for the preview; fixtures only, never the creator's own data (VTB-220 rule 4). */
  const [sample, setSample] = useState<SampleProfileId | 'none'>('none')
  /** Zoom is view state only, never stored in the document (VTB-220 rule 2). */
  const [zoom, setZoom] = useState(100)
  /** Preview mode hides editor outlines and runs the page's own actions (VTB-220 rule 3). */
  const [previewMode, setPreviewMode] = useState(initialPreview)
  /** The creator can override the template's direction in the preview (VTB-220 rule 5). */
  const [previewDir, setPreviewDir] = useState<'auto' | 'ltr' | 'rtl'>('auto')
  const [pane, setPane] = useState<Pane>('preview')
  /** Navigator search text; empty means the whole tree shows (VTB-230 rule 4). */
  const [navQuery, setNavQuery] = useState('')
  /** Drag reorder state for the navigator (VTB-230 rule 2). */
  const [dragId, setDragId] = useState<string | null>(null)
  const [dropHint, setDropHint] = useState<{ id: string; position: DropPosition } | null>(null)
  const [dropRefusal, setDropRefusal] = useState<string | null>(null)
  /** Inline rename in the navigator: the row being renamed and the draft label (VTB-230 rule 3). */
  const [renaming, setRenaming] = useState<string | null>(null)
  const [renameDraft, setRenameDraft] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [labelDraft, setLabelDraft] = useState('')
  const stateRef = useRef(state)
  stateRef.current = state
  const firstRender = useRef(true)

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    onChange(state.doc)
  }, [state.doc, onChange])

  const width = DEVICE_PREVIEW_WIDTHS[size]
  const bpId = activeBreakpointId(state.doc, width)
  const rows = useMemo(() => flattenPage(state.doc), [state.doc])
  // A search narrows the tree to its matches and the ancestors that reach them.
  const navRows = useMemo(() => {
    const found = searchTree(state.doc, rows, navQuery)
    if (found.visible.length === 0) return navQuery.trim() === '' ? rows : []
    const keep = new Set(found.visible)
    return rows.filter((r) => keep.has(r.id))
  }, [state.doc, rows, navQuery])
  // A big page renders only the visible slice of the tree (VTB-230 rule 5).
  const ROW_H = 44
  const windowed = navRows.length > 300
  const wind = useWindowedList({ itemCount: navRows.length, rowHeight: ROW_H, height: 480 })
  useEffect(() => {
    if (!windowed || !selected) return
    const index = navRows.findIndex((r) => r.id === selected)
    if (index < 0) return
    const el = wind.viewportRef.current
    if (!el) return
    if (index < wind.startIndex || index >= wind.endIndex) {
      el.scrollTop = Math.max(0, index * ROW_H - ROW_H * 3)
    }
  }, [windowed, selected, navRows, wind.viewportRef, wind.startIndex, wind.endIndex])
  const issues = useMemo(
    () => validateTemplateDocument(state.doc, { kinds: widgetKinds, mode: 'publish' }),
    [state.doc],
  )
  const selection = selected
    ? [selected, ...moreSelected.filter((x) => x !== selected)]
    : moreSelected
  const node = selected ? state.doc.nodes[selected] : undefined
  const entry = node ? getWidget(node.kind) : undefined
  const boundProps = node ? bindableProps(node.kind) : {}
  const bindingFor = (prop: string) =>
    Object.values(state.doc.bindings).find((b) => b.nodeId === node?.id && b.prop === prop)
  const rootId = state.doc.pages[0]?.root
  const isRoot = node?.id === rootId

  useEffect(() => {
    if (selected && !state.doc.nodes[selected]) setSelected(null)
  }, [selected, state.doc.nodes])
  useEffect(() => {
    setLabelDraft(node?.label ?? '')
  }, [node?.id, node?.label])

  const run = useCallback(
    (make: (doc: TemplateDocument) => CommandResult | null): boolean => {
      try {
        const cmd = make(stateRef.current.doc)
        if (!cmd) return false
        const r = execute(stateRef.current, cmd, { now: now(), validate: { kinds: widgetKinds } })
        if (r.ok) {
          setState(r.state)
          setNotice(null)
          return true
        }
        const reason = r.reason === 'patch' ? r.message : (r.errors[0]?.message ?? '')
        setNotice(t('template.editor.rejected', { reason }))
      } catch (e) {
        if (!(e instanceof CommandError)) throw e
        setNotice(t('template.editor.rejected', { reason: e.message }))
      }
      return false
    },
    [now, t],
  )

  const doUndo = () => canUndo(stateRef.current) && setState(undo(stateRef.current))
  const doRedo = () => canRedo(stateRef.current) && setState(redo(stateRef.current))

  const addWidget = (kind: string) => {
    let id: string | null = null
    if (
      run((d) => {
        const c = addWidgetNear(d, selected, kind)
        id = c.id
        return c
      }) &&
      id
    )
      setSelected(id)
  }
  const [tokenSkips, setTokenSkips] = useState<{ path: string; type: string }[] | null>(null)
  const importTokens = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as unknown
      const result = importDesignTokens(parsed)
      const names = Object.keys(result.tokens)
      if (names.length > 0) run((dd) => setTokens(dd, result.tokens))
      setTokenSkips(result.skipped.map((s) => ({ path: s.path, type: s.type })))
    } catch {
      setTokenSkips([{ path: file.name, type: t('template.tokens.badFile') }])
    }
  }

  const canMakePart =
    selected !== null &&
    selected !== rootId &&
    state.doc.nodes[selected] !== undefined &&
    state.doc.nodes[selected].kind !== 'part' &&
    !state.doc.pages.some((p) => p.root === selected)
  const makePart = () => {
    if (!selected) return
    run((d) => makePartNode(d, { id: selected }))
  }

  /** Clipboard payload lives in localStorage so a copy survives a reload (VTB-250). */
  const [pasteBlocked, setPasteBlocked] = useState<{ missing: string[] } | null>(null)

  const [deleteConfirm, setDeleteConfirm] = useState<{
    id: string
    problems: BindingProblem[]
  } | null>(null)

  const reallyRemove = (id: string) => {
    const rows0 = flattenPage(stateRef.current.doc)
    const at = rows0.findIndex((r) => r.id === id)
    if (run((d) => removeNode(d, id))) setSelected(rows0[at - 1]?.id ?? null)
  }

  /** Deleting a node other bindings depend on asks first and lists what breaks (VTB-230 rule 6). */
  const remove = (id: string) => {
    const problems = bindingsBrokenByDelete(stateRef.current.doc, id)
    if (problems.length > 0) {
      setDeleteConfirm({ id, problems })
      return
    }
    reallyRemove(id)
  }

  const copySelection = () => {
    const ids = selected ? [selected, ...moreSelected] : moreSelected
    if (ids.length === 0) return
    const payload = copyNodes(stateRef.current.doc, ids)
    try {
      window.localStorage.setItem(TRANSFER_KEY, JSON.stringify(payload))
      setNotice(t('template.transfer.copied', { count: ids.length }))
    } catch {
      setNotice(t('template.transfer.failed'))
    }
  }

  const pasteSelection = (acceptMissingVariables = false) => {
    let payload: unknown
    try {
      const raw = window.localStorage.getItem(TRANSFER_KEY)
      if (!raw) {
        setNotice(t('template.transfer.empty'))
        return
      }
      payload = JSON.parse(raw)
    } catch {
      setNotice(t('template.transfer.failed'))
      return
    }
    const doc = stateRef.current.doc
    const parentId = selected ? selected : doc.pages[0].root
    const target = doc.nodes[parentId]
    const takesChildren = target ? (getWidget(target.kind)?.acceptsChildren ?? false) : false
    const parent = takesChildren ? parentId : doc.pages[0].root
    const index = doc.nodes[parent]?.children.length ?? 0
    const cmd = pasteTransfer(doc, payload, { parentId: parent, index })
    if (!cmd.ok) {
      if (cmd.reason === 'missing-variables' && !acceptMissingVariables) {
        setPasteBlocked({ missing: cmd.missingVariables })
        return
      }
      setNotice(t('template.transfer.refused'))
      return
    }
    setPasteBlocked(null)
    if (run(() => cmd)) setNotice(t('template.transfer.pasted'))
  }

  const onTreeKey = (e: React.KeyboardEvent) => {
    if (!selected) return
    const at = rows.findIndex((r) => r.id === selected)
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const delta = e.key === 'ArrowDown' ? 1 : -1
      if (e.altKey) run((d) => moveSibling(d, selected, delta))
      else if (rows[at + delta]) setSelected(rows[at + delta].id)
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && selected !== rootId) {
      e.preventDefault()
      remove(selected)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      setRenameDraft(state.doc.nodes[selected]?.label ?? '')
      setRenaming(selected)
    }
  }
  const commitRename = () => {
    const id = renaming
    setRenaming(null)
    if (!id) return
    const next = renameDraft.trim()
    if (next === (state.doc.nodes[id]?.label ?? '')) return
    run((d) => setLabel(d, id, next))
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    const mod = e.metaKey || e.ctrlKey
    if (!mod) return
    if ((e.target as HTMLElement).closest('input, textarea, select')) return
    const key = e.key.toLowerCase()
    if (key === 'z') {
      e.preventDefault()
      if (e.shiftKey) doRedo()
      else doUndo()
      return
    }
    if (key === 'c') {
      e.preventDefault()
      copySelection()
      return
    }
    if (key === 'v') {
      e.preventDefault()
      pasteSelection()
    }
  }

  const dropPositionFor = (e: React.DragEvent<HTMLElement>): DropPosition => {
    const rect = e.currentTarget.getBoundingClientRect()
    const y = e.clientY - rect.top
    if (y < rect.height * 0.3) return 'before'
    if (y > rect.height * 0.7) return 'after'
    return 'inside'
  }
  const onRowDragOver = (e: React.DragEvent<HTMLElement>, targetId: string) => {
    if (!dragId) return
    const position = dropPositionFor(e)
    const check = checkDrop(state.doc, dragId, targetId, position)
    if (!check.ok) {
      setDropHint(null)
      return
    }
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDropHint((cur) =>
      cur && cur.id === targetId && cur.position === position ? cur : { id: targetId, position },
    )
  }
  const onRowDrop = (e: React.DragEvent<HTMLElement>, targetId: string) => {
    if (!dragId) return
    e.preventDefault()
    const position = dropPositionFor(e)
    const check = checkDrop(state.doc, dragId, targetId, position)
    setDropHint(null)
    if (!check.ok) {
      setDropRefusal(t(`template.nav.drop.${check.reason}`))
      return
    }
    setDropRefusal(null)
    const moving = dragId
    run((d) => moveTo(d, moving, targetId, position))
    setDragId(null)
  }

  const hiddenHere = node ? isHiddenAt(state.doc, node.id, width) : false
  const locked = false

  const structure = (
    <Panel title={t('template.nav.title')} className="min-w-0">
      <label className="block">
        <span className="sr-only">{t('template.nav.search')}</span>
        <input
          className="input"
          dir="auto"
          type="search"
          value={navQuery}
          placeholder={t('template.nav.search')}
          aria-label={t('template.nav.search')}
          data-testid="nav-search"
          onChange={(e) => setNavQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              setNavQuery('')
            }
          }}
        />
      </label>
      {navQuery.trim() !== '' && navRows.length === 0 && (
        <p className="text-xs text-tertiary" role="status">
          {t('template.nav.searchNone')}
        </p>
      )}
      <div aria-live="polite" role="status" data-testid="nav-drop-notice">
        {dropRefusal && <p className="text-xs text-amber-700 dark:text-amber-400">{dropRefusal}</p>}
      </div>
      <div
        role="tree"
        aria-label={t('template.nav.title')}
        className="space-y-0.5"
        onKeyDown={onTreeKey}
      >
        {(() => {
          const shown = windowed ? navRows.slice(wind.startIndex, wind.endIndex) : navRows
          const list = shown.map((r) => {
            const n = state.doc.nodes[r.id]
            const w = getWidget(r.kind)
            const sel = r.id === selected
            return (
              <button
                key={r.id}
                type="button"
                role="treeitem"
                draggable
                aria-selected={sel}
                onDragStart={(e) => {
                  setDragId(r.id)
                  setDropRefusal(null)
                  e.dataTransfer.effectAllowed = 'move'
                  // Firefox needs data on the transfer or the drag never starts.
                  e.dataTransfer.setData('text/plain', r.id)
                }}
                onDragEnd={() => {
                  setDragId(null)
                  setDropHint(null)
                }}
                onDragOver={(e) => onRowDragOver(e, r.id)}
                onDragLeave={() => setDropHint((cur) => (cur?.id === r.id ? null : cur))}
                onDrop={(e) => onRowDrop(e, r.id)}
                data-drop={
                  dropHint?.id === r.id
                    ? dropHint.position === 'inside'
                      ? 'inside'
                      : dropHint.position
                    : undefined
                }
                aria-level={r.depth + 1}
                tabIndex={sel || (!selected && r.depth === 0) ? 0 : -1}
                onClick={(e) => {
                  if (e.shiftKey || e.metaKey || e.ctrlKey) {
                    e.preventDefault()
                    setMoreSelected((cur) =>
                      cur.includes(r.id) ? cur.filter((x) => x !== r.id) : [...cur, r.id],
                    )
                    return
                  }
                  setSelected(r.id)
                  setMoreSelected([])
                }}
                style={{ paddingInlineStart: 8 + r.depth * 14 }}
                className={`flex min-h-11 w-full items-center gap-2 rounded-xl py-1.5 pe-2 text-start text-sm transition-colors duration-150 motion-reduce:transition-none ${
                  sel
                    ? 'bg-(--ac-soft)/50 text-strong dark:bg-(--ac-deep)/30'
                    : 'hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)'
                } ${
                  dropHint?.id === r.id
                    ? dropHint.position === 'inside'
                      ? 'ring-2 ring-(--ac-strong)'
                      : dropHint.position === 'before'
                        ? 'shadow-[inset_0_2px_0_0_var(--ac-strong)]'
                        : 'shadow-[inset_0_-2px_0_0_var(--ac-strong)]'
                    : ''
                } ${dragId === r.id ? 'opacity-60' : ''}`}
              >
                {renaming === r.id ? (
                  <input
                    className="input min-w-0 flex-1 !py-0.5 !text-sm"
                    dir="auto"
                    aria-label={t('template.nav.rename')}
                    autoFocus
                    maxLength={80}
                    value={renameDraft}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onBlur={commitRename}
                    onKeyDown={(e) => {
                      e.stopPropagation()
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        commitRename()
                      } else if (e.key === 'Escape') {
                        e.preventDefault()
                        setRenaming(null)
                      }
                    }}
                  />
                ) : (
                  <span dir="auto" className="min-w-0 flex-1 truncate">
                    {n?.label || (w ? t(w.labelKey) : r.kind)}
                  </span>
                )}
                {n?.lock === 'locked' && (
                  <span className="text-xs text-tertiary">{t('template.nav.locked')}</span>
                )}
                {r.kind === 'part' && (
                  <Badge tone="cyan" className="!px-1.5 !py-0 !text-10">
                    {t('template.part.badge')}
                  </Badge>
                )}
                {isHiddenAt(state.doc, r.id, width) && (
                  <span className="text-xs text-tertiary">{t('template.nav.hiddenHere')}</span>
                )}
              </button>
            )
          })
          if (!windowed) return list
          return (
            <div
              ref={wind.viewportRef as React.RefObject<HTMLDivElement>}
              onScroll={wind.onScroll}
              className="max-h-[70vh] overflow-y-auto"
              data-testid="nav-window"
            >
              <div style={{ height: wind.totalHeight, position: 'relative' }}>
                <div style={{ transform: `translateY(${wind.offsetY}px)` }} className="space-y-0.5">
                  {list}
                </div>
              </div>
            </div>
          )
        })()}
      </div>
      <p className="text-xs text-tertiary">{t('template.nav.hint')}</p>
      <div className="space-y-1">
        <label className="inline-flex cursor-pointer items-center rounded-xl border border-neutral-200 dark:border-(--hub-border) px-3 py-1 text-xs hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)">
          <span>{t('template.tokens.import')}</span>
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void importTokens(f)
              e.target.value = ''
            }}
          />
        </label>
        {tokenSkips && (
          <p dir="auto" className="text-xs text-tertiary">
            {tokenSkips.length === 0
              ? t('template.tokens.allImported')
              : t('template.tokens.skipped', {
                  list: tokenSkips.map((s) => `${s.path} (${s.type})`).join(', '),
                })}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          className="!px-3 !py-1 !text-xs"
          disabled={!canMakePart}
          onClick={makePart}
        >
          {t('template.part.make')}
        </Button>
        <span className="text-xs text-tertiary">{t('template.part.makeHint')}</span>
      </div>
      <div className="space-y-3 pt-1">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-tertiary">
          {t('template.add.title')}
        </h3>
        {GROUPS.map((g) => (
          <div key={g} className="space-y-1.5">
            <div className="text-xs text-tertiary">{t(`template.add.${g}`)}</div>
            <div className="flex flex-wrap gap-1.5">
              {WIDGETS.filter((w) => w.group === g).map((w) => (
                <Button
                  key={w.kind}
                  variant="secondary"
                  className="!px-3 !py-1 !text-xs"
                  onClick={() => addWidget(w.kind)}
                >
                  {t(w.labelKey)}
                </Button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Panel>
  )

  const preview = (
    <Panel
      title={t('template.canvas.title')}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs text-tertiary">
            <span>{t('template.sample.label')}</span>
            <select
              className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-transparent px-1.5 py-0.5 text-xs"
              value={sample}
              onChange={(e) => setSample(e.target.value as SampleProfileId | 'none')}
              data-testid="sample-profile"
            >
              <option value="none">{t('template.sample.none')}</option>
              {SAMPLE_PROFILES.map((p) => (
                <option key={p.id} value={p.id}>
                  {t(p.labelKey)}
                </option>
              ))}
            </select>
          </label>
          <Tabs
            label={t('template.canvas.size')}
            value={size}
            onChange={setSize}
            items={[
              { key: 'phone', label: t('template.canvas.phone') },
              { key: 'tablet', label: t('template.canvas.tablet') },
              { key: 'desktop', label: t('template.canvas.desktop') },
            ]}
          />
          <label className="flex items-center gap-1.5 text-xs text-tertiary">
            <span>{t('template.canvas.zoom')}</span>
            <select
              className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-transparent px-1.5 py-0.5 text-xs"
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              data-testid="template-canvas-zoom"
            >
              {[25, 50, 75, 100, 125, 150, 200].map((z) => (
                <option key={z} value={z}>
                  {z}%
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1.5 text-xs text-tertiary">
            <span>{t('template.canvas.dir')}</span>
            <select
              className="rounded-lg border border-neutral-200 dark:border-(--hub-border) bg-transparent px-1.5 py-0.5 text-xs"
              value={previewDir}
              onChange={(e) => setPreviewDir(e.target.value as 'auto' | 'ltr' | 'rtl')}
              data-testid="template-preview-direction"
            >
              <option value="auto">{t('template.canvas.dir.auto')}</option>
              <option value="ltr">{t('template.canvas.dir.ltr')}</option>
              <option value="rtl">{t('template.canvas.dir.rtl')}</option>
            </select>
          </label>
          <Button
            variant={previewMode ? 'primary' : 'secondary'}
            aria-pressed={previewMode}
            onClick={() => setPreviewMode((v) => !v)}
            className="!px-3 !py-1 !text-xs"
          >
            {t('template.canvas.previewToggle')}
          </Button>
        </div>
      }
      className="min-w-0"
    >
      <div className="overflow-x-auto rounded-2xl bg-neutral-50 p-3 sm:p-5 dark:bg-(--hub-sunken)">
        <div
          data-testid="template-canvas"
          data-preview={previewMode ? 'on' : 'off'}
          dir={previewDir === 'auto' ? undefined : previewDir}
          onClick={() => setSelected(null)}
          data-a11y-pointer-shortcut="click the canvas background to clear the selection; the outline tree below is the keyboard path for selecting a node"
          style={{ width, maxWidth: '100%', zoom: `${zoom}%` }}
          className="panel-solid mx-auto min-h-48 rounded-2xl border border-neutral-200 p-4 transition-[width] duration-300 motion-reduce:transition-none dark:border-(--hub-border)"
        >
          {rows.length <= 1 ? (
            <p className="py-10 text-center text-sm text-tertiary">{t('template.canvas.empty')}</p>
          ) : null}
          {previewMode ? (
            <TemplateActionHost
              doc={state.doc}
              width={width}
              t={t}
              reducedMotion={reducedMotion}
              data={sample === 'none' ? undefined : { source: sampleSource(sample) }}
            />
          ) : (
            <TemplateRender
              doc={state.doc}
              width={width}
              selectedId={selected}
              onSelect={setSelected}
              t={t}
              reducedMotion={reducedMotion}
              showBindingErrors
              data={sample === 'none' ? undefined : { source: sampleSource(sample) }}
            />
          )}
        </div>
      </div>
    </Panel>
  )

  const settings = (
    <Panel title={t('template.inspector.title')} className="min-w-0">
      {selection.length > 1 ? (
        <div className="space-y-3">
          <p className="text-sm text-secondary">
            {t('template.multi.count', { count: selection.length })}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <Button
              variant="secondary"
              className="!px-3 !py-1 !text-xs"
              onClick={() => {
                const bp = bpId ?? stateRef.current.doc.breakpoints[0]?.id
                if (bp) run((dd) => setHiddenMany(dd, selection, bp, true))
              }}
            >
              {t('template.multi.hide')}
            </Button>
            <Button
              variant="secondary"
              className="!px-3 !py-1 !text-xs"
              onClick={() => run((dd) => setLockMany(dd, selection, 'locked'))}
            >
              {t('template.multi.lock')}
            </Button>
            <Button
              variant="secondary"
              className="!px-3 !py-1 !text-xs"
              onClick={() => {
                if (run((dd) => removeMany(dd, selection))) {
                  setSelected(null)
                  setMoreSelected([])
                }
              }}
            >
              {t('template.multi.delete')}
            </Button>
          </div>
          <p className="text-xs text-tertiary">{t('template.multi.hint')}</p>
        </div>
      ) : !node ? (
        <p className="text-sm text-tertiary">{t('template.inspector.none')}</p>
      ) : (
        <div className="space-y-4">
          {node.kind === 'part' && (
            <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-(--hub-border) p-3">
              <p className="text-xs text-tertiary">{t('template.part.instanceNotice')}</p>
              <Button
                variant="secondary"
                className="!px-3 !py-1 !text-xs"
                onClick={() => run((dd) => detachPartNode(dd, node.id))}
              >
                {t('template.part.detach')}
              </Button>
            </div>
          )}
          <TextField
            label={t('template.inspector.label')}
            dir="auto"
            value={labelDraft}
            maxLength={80}
            onChange={(e) => setLabelDraft(e.target.value)}
            onBlur={() =>
              labelDraft.trim() !== (node.label ?? '') &&
              run((d) => setLabel(d, node.id, labelDraft))
            }
            onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
          />
          <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-(--hub-border) p-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-tertiary">
              {t('template.actions.title')}
            </div>
            {readNodeActions(node.actions).length === 0 ? (
              <p className="text-xs text-tertiary">{t('template.actions.none')}</p>
            ) : (
              <ul className="space-y-1">
                {readNodeActions(node.actions).map((a, i) => (
                  <li key={`${a.action}:${i}`} className="flex items-center justify-between gap-2">
                    <span dir="auto" className="min-w-0 flex-1 truncate text-sm">
                      {t(`template.actions.action.${a.action}`)}
                      {Object.values(a.args).length > 0 &&
                        ` · ${Object.values(a.args)
                          .map((v) => String(v))
                          .join(', ')
                          .slice(0, 40)}`}
                    </span>
                    <Button
                      variant="ghost"
                      className="!px-2 !py-1 !text-xs"
                      aria-label={t('template.actions.remove')}
                      onClick={() =>
                        run((d) =>
                          setActions(
                            d,
                            node.id,
                            readNodeActions(node.actions).filter((_, j) => j !== i),
                          ),
                        )
                      }
                    >
                      ×
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <SelectField
              label={t('template.actions.add')}
              value={newAction}
              onChange={(e) => {
                setNewAction(e.target.value)
                setNewArg('')
              }}
            >
              {ACTIONS.map((name) => (
                <option key={name} value={name}>
                  {t(`template.actions.action.${name}`)}
                </option>
              ))}
            </SelectField>
            {newAction === 'navigate' ? (
              <SelectField
                label={t('template.actions.arg.page')}
                value={newArg}
                onChange={(e) => setNewArg(e.target.value)}
              >
                <option value="">—</option>
                {state.doc.pages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </SelectField>
            ) : newAction === 'setVariable' || newAction === 'toggleVariable' ? (
              <SelectField
                label={t('template.actions.arg.variable')}
                value={newArg}
                onChange={(e) => setNewArg(e.target.value)}
              >
                <option value="">—</option>
                {Object.values(state.doc.variables).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </SelectField>
            ) : (
              <TextField
                label={t(
                  newAction === 'openLink'
                    ? 'template.actions.arg.url'
                    : newAction === 'startFocus'
                      ? 'template.actions.arg.minutes'
                      : newAction === 'markDone'
                        ? 'template.actions.arg.item'
                        : newAction === 'openBlueprint'
                          ? 'template.actions.arg.ref'
                          : 'template.actions.arg.scope',
                )}
                dir={newAction === 'openLink' ? 'ltr' : 'auto'}
                value={newArg}
                onChange={(e) => setNewArg(e.target.value)}
              />
            )}
            <Button
              variant="secondary"
              className="!px-3 !py-1 !text-xs"
              onClick={() =>
                run((d) =>
                  setActions(d, node.id, [
                    ...readNodeActions(node.actions),
                    {
                      event: 'tap',
                      action: newAction as (typeof ACTIONS)[number],
                      args:
                        newAction === 'startFocus'
                          ? { minutes: Number(newArg) || 25 }
                          : newAction === 'navigate' ||
                              newAction === 'setVariable' ||
                              newAction === 'toggleVariable'
                            ? newAction === 'navigate'
                              ? { pageId: newArg }
                              : { id: newArg }
                            : newAction === 'openLink'
                              ? { url: newArg }
                              : newAction === 'markDone'
                                ? { itemId: newArg }
                                : newAction === 'openBlueprint'
                                  ? { ref: newArg }
                                  : { scope: newArg },
                    },
                  ]),
                )
              }
            >
              {t('template.actions.add')}
            </Button>
          </div>
          <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-(--hub-border) p-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-tertiary">
              {t('template.motion.title')}
            </div>
            <SelectField
              label={t('template.motion.preset')}
              value={node.motion?.preset ?? ''}
              onChange={(e) =>
                run((d) =>
                  setMotion(d, node.id, e.target.value === '' ? null : { preset: e.target.value }),
                )
              }
            >
              <option value="">{t('template.motion.none')}</option>
              {MOTION_PRESETS.map((preset) => (
                <option key={preset} value={preset}>
                  {t(`template.motion.preset.${preset}`)}
                </option>
              ))}
            </SelectField>
            {node.motion && (
              <TextField
                label={t('template.motion.duration')}
                type="number"
                min={MOTION_MIN_MS}
                max={MOTION_MAX_MS}
                step={10}
                value={String(node.motion.duration)}
                onChange={(e) =>
                  run((d) =>
                    setMotion(d, node.id, {
                      preset: node.motion?.preset ?? 'fadeIn',
                      duration: Number(e.target.value),
                    }),
                  )
                }
              />
            )}
            <p className="text-xs text-tertiary">{t('template.motion.hint')}</p>
          </div>
          {entry &&
            Object.entries(entry.props).map(([name, prop]) => (
              <PropControl
                key={`${node.id}:${name}`}
                kind={node.kind}
                name={name}
                prop={prop}
                value={propValue(node.kind, node.props, name)}
                isSet={Object.prototype.hasOwnProperty.call(node.props, name)}
                disabled={locked}
                t={t}
                boundType={boundProps[name]}
                binding={bindingFor(name)}
                onBind={(sourceId) => run((d) => bindProp(d, node.id, name, sourceId))}
                onUnbind={() => run((d) => unbindProp(d, node.id, name))}
                onSet={(v) => run((d) => setProp(d, node.id, name, v, `type:${node.id}:${name}`))}
                onReset={() => run((d) => removeProp(d, node.id, name))}
              />
            ))}
          <SelectField
            label={t('template.inspector.lock')}
            value={node.lock}
            onChange={(e) => run((d) => setLock(d, node.id, e.target.value as NodeLock))}
          >
            {(['locked', 'open', 'input'] as const).map((l) => (
              <option key={l} value={l}>
                {t(`template.inspector.lock.${l}`)}
              </option>
            ))}
          </SelectField>
          {bpId && (
            <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={hiddenHere}
                onChange={(e) => run((d) => setHidden(d, node.id, bpId, e.target.checked))}
              />
              {t('template.inspector.hideHere')}
            </label>
          )}
          <StyleSection
            doc={state.doc}
            nodeId={node.id}
            width={width}
            breakpointId={bpId}
            sizeLabel={t(`template.canvas.${size}`)}
            run={run}
            t={t}
          />
          {isRoot ? (
            <p className="text-xs text-tertiary">{t('template.inspector.rootNote')}</p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <IconButton
                label={t('template.inspector.moveUp')}
                onClick={() => run((d) => moveSibling(d, node.id, -1))}
              >
                <ArrowUp className="h-4 w-4" />
              </IconButton>
              <IconButton
                label={t('template.inspector.moveDown')}
                onClick={() => run((d) => moveSibling(d, node.id, 1))}
              >
                <ArrowDown className="h-4 w-4" />
              </IconButton>
              <Button
                variant="danger"
                icon={<Trash2 className="h-4 w-4" />}
                onClick={() => remove(node.id)}
              >
                {t('template.inspector.remove')}
              </Button>
            </div>
          )}
        </div>
      )}
    </Panel>
  )

  const problems = [...issues.errors, ...issues.warnings]

  return (
    <div className="space-y-4" onKeyDown={onKeyDown} data-testid="template-editor">
      <div className="flex flex-wrap items-end gap-3">
        <Button
          variant="ghost"
          icon={<ArrowLeft className="h-4 w-4 rtl:rotate-180" />}
          onClick={onBack}
        >
          {t('template.studio.back')}
        </Button>
        <div className="min-w-48 flex-1">
          <TitleField
            doc={state.doc}
            label={t('template.editor.title')}
            onCommit={(v) => run((d) => setTemplateTitle(d, v))}
          />
        </div>
        <div className="flex items-center gap-1">
          {onRelease && (
            <Button
              variant="secondary"
              aria-expanded={releasing}
              onClick={() => setReleasing((v) => !v)}
            >
              {t('template.release.open')}
            </Button>
          )}
          <IconButton label={t('template.editor.undo')} disabled={!canUndo(state)} onClick={doUndo}>
            <Undo2 className="h-4 w-4" />
          </IconButton>
          <IconButton label={t('template.editor.redo')} disabled={!canRedo(state)} onClick={doRedo}>
            <Redo2 className="h-4 w-4" />
          </IconButton>
        </div>
      </div>
      {issues.errors.length > 0 && (
        <Panel title={t('template.readiness.title')} data-testid="publish-readiness">
          <p className="pb-2 text-sm text-secondary">
            {t('template.readiness.blocked', { count: issues.errors.length })}
          </p>
          <ul className="space-y-1">
            {issues.errors.slice(0, 20).map((issue, i) => (
              <li key={`${issue.code}:${i}`}>
                <button
                  type="button"
                  className="w-full rounded-xl px-2 py-1 text-start text-sm hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
                  onClick={() => {
                    if (issue.nodeId) {
                      setSelected(issue.nodeId)
                      setPane('settings')
                    }
                  }}
                >
                  <span dir="auto" className="block truncate">
                    {issue.message}
                  </span>
                  <span dir="ltr" className="block text-xs text-tertiary">
                    {issue.path}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      {releasing && onRelease && (
        <ReleasePanel
          doc={state.doc}
          releases={releases}
          locale={locale}
          now={now}
          t={t}
          onClose={() => setReleasing(false)}
          onRelease={onRelease}
          onReleaseUpdate={onReleaseUpdate}
          onInstall={onInstall}
          blockedReason={
            issues.errors.length > 0
              ? t('template.readiness.blocked', { count: issues.errors.length })
              : null
          }
        />
      )}
      <div aria-live="polite" role="status">
        {notice && <Callout tone="warning">{notice}</Callout>}
      </div>
      {pasteBlocked && (
        <div data-testid="paste-blocked">
          <Callout tone="warning">
            <div className="space-y-1">
              <div dir="auto">
                {t('template.transfer.missing', { list: pasteBlocked.missing.join(', ') })}
              </div>
              <div className="flex gap-2 pt-1">
                <Button onClick={() => pasteSelection(true)}>
                  {t('template.transfer.pasteWithout')}
                </Button>
                <Button variant="secondary" onClick={() => setPasteBlocked(null)}>
                  {t('template.transfer.cancel')}
                </Button>
              </div>
            </div>
          </Callout>
        </div>
      )}
      {deleteConfirm && (
        <div data-testid="delete-confirm">
          <Callout tone="warning">
            <div dir="auto" className="space-y-1">
              <div>{t('template.nav.deleteBreaks', { count: deleteConfirm.problems.length })}</div>
              <ul className="list-disc ps-4 text-xs">
                {deleteConfirm.problems.map((p) => (
                  <li key={p.bindingId} dir="auto">
                    {p.message}
                  </li>
                ))}
              </ul>
              <div className="flex gap-2 pt-1">
                <Button
                  variant="danger"
                  onClick={() => {
                    const id = deleteConfirm.id
                    setDeleteConfirm(null)
                    reallyRemove(id)
                  }}
                >
                  {t('template.nav.deleteAnyway')}
                </Button>
                <Button variant="secondary" onClick={() => setDeleteConfirm(null)}>
                  {t('template.nav.deleteCancel')}
                </Button>
              </div>
            </div>
          </Callout>
        </div>
      )}
      {!recordsStudyActivity(state.doc) && (
        <div data-testid="notes-only-warning">
          <Callout tone="warning">{t('template.warn.notesOnly')}</Callout>
        </div>
      )}
      <div className="lg:hidden">
        <Tabs
          label={t('template.studio.title')}
          value={pane}
          onChange={setPane}
          items={[
            { key: 'structure', label: t('template.nav.title') },
            { key: 'preview', label: t('template.canvas.title') },
            { key: 'settings', label: t('template.inspector.title') },
          ]}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)_300px]">
        <div className={pane === 'structure' ? '' : 'hidden lg:block'}>{structure}</div>
        <div className={pane === 'preview' ? '' : 'hidden lg:block'}>{preview}</div>
        <div className={pane === 'settings' ? '' : 'hidden lg:block'}>{settings}</div>
      </div>
      <p className="text-xs text-tertiary" data-testid="template-issues">
        {problems.length === 0
          ? t('template.editor.noIssues')
          : `${t('template.editor.issues')}: ${problems.map((p) => p.message).join(' · ')}`}
      </p>
    </div>
  )
}

function TitleField({
  doc,
  label,
  onCommit,
}: {
  doc: TemplateDocument
  label: string
  onCommit: (v: string) => void
}) {
  const [v, setV] = useState(doc.title)
  useEffect(() => setV(doc.title), [doc.title])
  return (
    <TextField
      label={label}
      dir="auto"
      value={v}
      maxLength={120}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => v.trim() !== '' && v !== doc.title && onCommit(v)}
      onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
    />
  )
}
