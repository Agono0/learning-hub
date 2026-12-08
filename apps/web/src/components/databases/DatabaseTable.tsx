'use client'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  type CellValue,
  defaultTablePresentation,
  presentationWindow,
  presentationColumns,
  cellLink,
  cellText,
  linkWarningMessage,
  cellValue,
  computeFormulaTable,
  computeRollupTable,
  gridCopyTsv,
  groupedGridRows,
  groupId,
  groupCellValue,
  localLookup,
  isBoardDropTarget,
  isIdProperty,
  missingRequired,
  propertySpec,
  danglingRelations,
  relationLabels,
  relationTargets,
  resolveButtonRun,
  type DatabaseProperty,
  type DatabaseRow,
  type DatabaseState,
  type QueryResult,
} from '@learning-hub/core/databases/index'
import type { FormulaCell } from '@learning-hub/core/databases/formula/index'
import { formulaCellDisplay, formulaColumnDisplay } from '@/lib/database-formula-display'
import { useAppFormatters } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { DatabaseBoard } from './DatabaseBoard'
import { DatabaseList } from './DatabaseList'
import { DatabaseCellEditor } from './DatabaseCellEditor'
import { DatabaseDanglingRepair } from './DatabaseDanglingRepair'
import { DatabaseRelationSourcesToggle } from './DatabaseRelationSources'
import { useRelationChoices } from './useRelationChoices'
import { DatabaseCheckbox } from './DatabaseCheckbox'
import { useGridEdit } from './useGridEdit'
import { useConfirm } from '@/components/ui/use-confirm'
import { nextGridCell, tabGridCell } from './grid-navigation'
import type { GridAnchor } from '@/lib/database-grid-ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import type { Translator } from '@learning-hub/core/i18n/index'
import type { WorkspaceFileView } from '@/lib/database-files'
import { useWorkspaceFiles } from './useWorkspaceFiles'
import { MotionSurface } from '@/motion'
import './databases-lane-catalogs'

function formulaTitle(cell: FormulaCell | undefined): string | undefined {
  return cell && !cell.ok ? cell.error.message : undefined
}

/** Rollup values are read-only numbers, dates or lists; nothing to edit in the cell (DBS-150). */
function rollupText(value: CellValue | undefined): string {
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.join(', ')
  if (typeof value === 'object') return ''
  return String(value)
}

/**
 * A checkbox or a select is its own control; text, number and date cells open an editor on use.
 *
 * A files cell is not: it reads as a count and opens the file editor on use. Six files must not be
 * six ids wide, and a table of upload inputs is a picker in every row (#6388).
 */
function inlineControl(property: DatabaseProperty): boolean {
  return (
    property.type === 'checkbox' ||
    property.type === 'select' ||
    property.type === 'multi_select' ||
    property.type === 'created_time' ||
    property.type === 'edited_time'
  )
}

/**
 * A files cell reads as a count of its `workspace_files.id` values, never as the ids themselves.
 *
 * An id whose file is gone is still shown, by id, exactly as the editor shows it: the quiet view
 * must not be the one that hides a broken reference. While the list is still loading nothing is
 * called missing, because nothing is known yet (#6388).
 */
function FilesCell({
  value,
  files,
  t,
}: {
  value: CellValue
  files: WorkspaceFileView[] | null
  t: Translator['t']
}) {
  const ids = Array.isArray(value) ? value.map(String) : []
  if (!ids.length) return null
  const known = new Set((files ?? []).map((file) => file.id))
  const missing = files ? ids.filter((id) => !known.has(id)) : []
  return (
    <span dir="auto" className="block min-h-6 w-full break-words py-1">
      {t('database.files.count', { count: ids.length ?? 0 })}
      {missing.map((id) => (
        <span
          key={id}
          dir="ltr"
          data-missing-file={id}
          className="ms-1 font-mono text-xs text-rose-700 dark:text-rose-300"
        >
          {id}
        </span>
      ))}
    </span>
  )
}

export function DatabaseTable({
  database,
  result,
  viewId,
  edit,
  trash,
  selected = [],
  toggleSelection,
  selectWindow,
  selectGroup,
  createRow,
  selectionLabel,
  changed,
  openRow,
}: {
  openRow?: (rowId: string) => void
  database: DatabaseState
  result: QueryResult
  viewId: string
  edit: (rowId: string, propertyId: string, value: CellValue) => Promise<void>
  trash: (rowId: string) => Promise<void>
  selected?: string[]
  toggleSelection?: (id: string, range: boolean) => void
  selectWindow?: (checked: boolean) => void
  /** Select or clear every row of one group (DBS-331). */
  selectGroup?: (rowIds: string[], checked: boolean) => void
  /** Create a row already in a group (DBS-331); without it the group header has no add button. */
  createRow?: (group: { propertyId: string; value: CellValue } | null) => Promise<void>
  selectionLabel?: string
  /** Reload the rows after a range paste or fill; without it grid editing is off. */
  changed?: () => void
}) {
  const [top, setTop] = useState(0)
  const viewport = useRef<HTMLDivElement>(null)
  useEffect(() => {
    setTop(0)
    if (viewport.current) viewport.current.scrollTop = 0
  }, [viewId, result])
  const view = database.views.find((v) => v.id === viewId)!
  // Formula values are computed on read from the visible rows (DBS-060, DBS-064).
  const formulaTable = useMemo(
    () => computeFormulaTable(database, result.rows, { locale: 'en' }),
    [database, result.rows],
  )
  /**
   * What each formula column shows as (DBS-063): the type the rule decides, the formats an author may
   * choose, and whether the branches return more than one concrete type.
   */
  const formulaDisplays = useMemo(() => {
    const map = new Map<string, ReturnType<typeof formulaColumnDisplay>>()
    for (const property of database.properties) {
      if (property.type !== 'formula') continue
      map.set(property.id, formulaColumnDisplay(property.config?.formula))
    }
    return map
  }, [database.properties])
  // Rollups aggregate the related rows of the visible window (DBS-150).
  const rollupTable = useMemo(
    () => computeRollupTable(database, result.rows, localLookup(database)),
    [database, result.rows],
  )
  const rowTitles = useMemo(
    () => new Map(database.rows.map((r) => [r.id, r.title || r.id])),
    [database.rows],
  )
  const relationChoices = useRelationChoices(database)
  // DBS-228: the focused cell is where a range paste starts and a fill copies from.
  const [anchor, setAnchor] = useState<GridAnchor | null>(null)
  // The cell whose editor is open; every other text cell shows its value as text.
  const [editing, setEditing] = useState<GridAnchor | null>(null)
  const [dragTarget, setDragTarget] = useState<GridAnchor | null>(null)
  const workspaceFiles = useWorkspaceFiles()
  const locale = useStoredSetting<string>('language.locale'),
    fmt = useAppFormatters(),
    // Database dates read Gregorian whatever calendar the rest of the app uses.
    cellDate = (date: Date, options?: Intl.DateTimeFormatOptions) =>
      fmt.date(date, { calendar: 'gregory', ...options }),
    { t } = useAppTranslator(locale)
  const settings = view.config.table ?? defaultTablePresentation(),
    columns = presentationColumns(database, view.config),
    {
      height: rowHeight,
      start,
      end,
      before,
      after,
    } = presentationWindow(result.rows.length, Math.max(0, top - 52), settings)
  const grid = useGridEdit({
    database,
    rowIds: result.rows.map((r) => r.id),
    propertyIds: columns.map((c) => c.property.id),
    changed,
    t,
  })
  // DBS-331: a grouped table shows headers, so it lays out its own row order.
  const [collapsed, setCollapsed] = useState<string[]>([])
  const [linkNotice, setLinkNotice] = useState<{ rowId: string; text: string } | null>(null)
  const groupedRows =
    view.config.groupBy !== null && result.groups.length ? groupedGridRows(result, collapsed) : null
  const groupProperty = database.properties.find(
    (p) => p.id === view.config.groupBy && p.deletedAt === null,
  )
  const canAddToGroup = Boolean(createRow && groupProperty && isBoardDropTarget(groupProperty))
  const addToGroup = (key: string | null) => {
    if (!createRow || !groupProperty) return
    const drop = groupCellValue(groupProperty, key)
    // The no-value group needs no value: the new row starts empty.
    if (drop)
      void createRow(
        drop.value === null ? null : { propertyId: groupProperty.id, value: drop.value },
      )
  }
  const groupRowIds = (key: string | null) =>
    result.groups.find((group) => group.key === key)?.rowIds ?? []
  const visualRowIds = groupedRows
    ? groupedRows.flatMap((item) => (item.kind === 'row' ? [item.row.id] : []))
    : result.rows.map((r) => r.id)
  if (view.layout === 'list')
    return (
      <DatabaseList
        database={database}
        view={view}
        result={result}
        edit={edit}
        trash={trash}
        selected={selected}
        toggleSelection={toggleSelection}
        selectionLabel={selectionLabel}
      />
    )
  if (view.layout === 'board')
    return (
      <DatabaseBoard
        database={database}
        view={view}
        result={result}
        edit={edit}
        selected={selected}
        toggleSelection={toggleSelection}
        selectionLabel={selectionLabel}
      />
    )
  // Keyboard grid: one Tab stop enters the table, arrows move between cells, and
  // text editors keep their own arrow keys so the caret still works.
  const firstRow = result.rows.find((r) => r.id === visualRowIds[0])
  const activeCell =
    anchor ??
    (columns.length && firstRow ? { rowId: firstRow.id, propertyId: columns[0].property.id } : null)
  const focusCell = (rowId: string, propertyId: string) => {
    const cell = viewport.current?.querySelector<HTMLElement>(
      `[data-cell][data-row-id="${rowId}"][data-property-id="${propertyId}"]`,
    )
    if (!cell) return
    const inner = cell.querySelector<HTMLElement>(
      'a[href], button, select, textarea, input:not([type="hidden"])',
    )
    ;(inner ?? cell).focus()
  }
  const moveCell = (from: HTMLElement, rowStep: number, colStep: number) => {
    const cell = from.closest<HTMLElement>('[data-cell]')
    if (!cell?.dataset.rowId || !cell.dataset.propertyId) return
    const next = nextGridCell(
      visualRowIds,
      columns.map((c) => c.property.id),
      { rowId: cell.dataset.rowId, propertyId: cell.dataset.propertyId },
      rowStep,
      colStep,
    )
    if (next) focusCell(next.rowId, next.propertyId)
  }
  const onGridKeyDown = (e: React.KeyboardEvent) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    const target = e.target as HTMLElement
    // The fill handle has its own arrow handling.
    if (target.closest('[data-testid="fill-handle"]')) return
    if (target.closest('textarea, select, input:not([type="checkbox"]):not([type="radio"])')) return
    const cell = target.closest<HTMLElement>('[data-cell]')
    if (!cell?.dataset.rowId || !cell.dataset.propertyId) return
    const at = { rowId: cell.dataset.rowId, propertyId: cell.dataset.propertyId }
    // DBS-325 rule 1: Tab and Shift+Tab cross property boundaries, so they never leave the grid.
    if (e.key === 'Tab') {
      const next = tabGridCell(
        visualRowIds,
        columns.map((c) => c.property.id),
        at,
        e.shiftKey,
      )
      if (!next) return
      e.preventDefault()
      focusCell(next.rowId, next.propertyId)
      return
    }
    // DBS-325 rule 2: Enter opens the active cell's editor.
    if (e.key === 'Enter' && !editing) {
      const property = columns.find((c) => c.property.id === at.propertyId)?.property
      if (property && !inlineControl(property) && property.type !== 'title') {
        e.preventDefault()
        setEditing(at)
        return
      }
    }
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[
      e.key
    ] as [number, number] | undefined
    if (!step) return
    e.preventDefault()
    moveCell(cell, step[0], step[1])
  }
  // DBS-330: selected rows copy with their header; otherwise the focused cell.
  const onCopy = (e: React.ClipboardEvent) => {
    const target = e.target as HTMLElement
    const editor = target.closest<HTMLInputElement | HTMLTextAreaElement>('input, textarea')
    if (editor && editor.selectionStart !== editor.selectionEnd) return
    const visible = columns.map((c) => c.property)
    let text = ''
    if (selected.length)
      text = gridCopyTsv({
        rows: result.rows.filter((r) => selected.includes(r.id)),
        properties: visible,
        header: true,
        locale,
      })
    else {
      const cell = target.closest<HTMLElement>('[data-cell]')
      const row = result.rows.find((r) => r.id === cell?.dataset.rowId)
      const property = visible.find((p) => p.id === cell?.dataset.propertyId)
      if (row && property) text = gridCopyTsv({ rows: [row], properties: [property], locale })
    }
    if (!text) return
    e.clipboardData.setData('text/plain', text)
    e.preventDefault()
  }
  // DBS-230: the row's page link, ready to paste to someone.
  const copyRowLink = async (row: DatabaseRow) => {
    const link = `${window.location.origin}/p?pageId=${encodeURIComponent(row.pageId)}`
    try {
      await navigator.clipboard.writeText(link)
      setLinkNotice({ rowId: row.id, text: t('database.grid.linkCopied') })
    } catch {
      setLinkNotice({ rowId: row.id, text: `${t('database.grid.copyFailed')} ${link}` })
    }
  }
  const sortOf = (propertyId: string) => view.config.sorts.find((s) => s.propertyId === propertyId)
  const ariaSort = (propertyId: string) => {
    const sort = sortOf(propertyId)
    return sort ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'
  }
  const columnStyle = (column: (typeof columns)[number]) => ({
    width: column.width,
    minWidth: column.width,
    maxWidth: column.width,
    ...(column.pinned ? { insetInlineStart: column.offset } : {}),
  })
  const renderRow = (row: DatabaseRow, rowIndex: number, prefix = '') => (
    <tr
      key={prefix + row.id}
      role="row"
      aria-rowindex={rowIndex + 2}
      data-row-id={row.id}
      style={{ height: rowHeight }}
    >
      {columns.map((column, columnIndex) => {
        const p = column.property
        return (
          <td
            key={p.id}
            role="gridcell"
            aria-colindex={columnIndex + 1}
            tabIndex={activeCell?.rowId === row.id && activeCell.propertyId === p.id ? 0 : -1}
            data-cell=""
            data-row-id={row.id}
            data-property-id={p.id}
            onFocus={() => setAnchor({ rowId: row.id, propertyId: p.id })}
            style={columnStyle(column)}
            className={`${column.pinned ? 'z-10 md:sticky ' : 'relative '}${
              dragTarget?.rowId === row.id || dragTarget?.propertyId === p.id
                ? 'bg-neutral-100 dark:bg-neutral-900 '
                : ''
            }border-b border-neutral-200 bg-white align-top dark:border-neutral-700 dark:bg-neutral-950`}
          >
            <div style={{ height: rowHeight - 1 }} className="overflow-auto p-2">
              {p.type === 'title' && (
                <div className="mb-1 flex min-w-0 items-start gap-2">
                  {toggleSelection && (
                    <DatabaseCheckbox
                      className="mt-2"
                      aria-label={`${selectionLabel}: ${row.title || row.id}`}
                      checked={selected.includes(row.id)}
                      onChange={() => {}}
                      onClick={(e) => toggleSelection(row.id, e.shiftKey)}
                    />
                  )}
                  <a
                    className="min-h-11 min-w-0 break-words py-2 underline"
                    href={`/p?pageId=${encodeURIComponent(row.pageId)}`}
                    dir="auto"
                    onClick={(event) => {
                      if (openRow && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
                        event.preventDefault()
                        openRow(row.id)
                      }
                    }}
                  >
                    {row.title || t('database.presentation.untitled')}
                  </a>
                  {missingRequired(database.properties, row).length > 0 && (
                    <span
                      data-incomplete-row={row.id}
                      role="img"
                      aria-label={t('database.views.incomplete')}
                      title={t('database.views.incomplete')}
                      className="mt-3 inline-block h-2 w-2 shrink-0 rounded-full bg-amber-500"
                    />
                  )}
                </div>
              )}
              {p.type === 'formula' && (
                <span
                  data-formula-cell={`${row.id}:${p.id}`}
                  data-formula-error={
                    formulaTable.get(row.id)?.[p.id]?.ok === false ? '' : undefined
                  }
                  data-formula-mixed={formulaDisplays.get(p.id)?.mixed ? '' : undefined}
                  title={formulaTitle(formulaTable.get(row.id)?.[p.id])}
                  dir="auto"
                  className={`block min-h-6 w-full break-words py-1 ${
                    formulaTable.get(row.id)?.[p.id]?.ok === false
                      ? 'font-mono text-rose-700 dark:text-rose-300'
                      : ''
                  }`}
                >
                  {formulaCellDisplay(
                    formulaTable.get(row.id)?.[p.id],
                    p.config?.format,
                    p.config?.currency,
                  )}
                </span>
              )}
              {p.type === 'rollup' && (
                <span
                  data-rollup-cell={`${row.id}:${p.id}`}
                  dir="auto"
                  className="block min-h-6 w-full break-words py-1"
                >
                  {rollupText(rollupTable.values.get(`${row.id}:${p.id}`))}
                </span>
              )}
              {p.type === 'button' ? (
                <ButtonCell property={p} row={row} database={database} locale={locale} t={t} />
              ) : isIdProperty(p.type) ? (
                // A server-assigned id reads as a chip: monospace, left to right even in an RTL
                // page, and never an editor (DBS-191 rule 4).
                <span
                  data-id-cell={`${row.id}:${p.id}`}
                  dir="ltr"
                  className="mt-1 inline-flex max-w-full items-center rounded-full bg-neutral-100 px-2 py-0.5 font-mono text-xs tabular-nums text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                >
                  {cellText(row, p, locale, fmt.numerals, cellDate)}
                </span>
              ) : (
                propertySpec(p.type).readOnly && (
                  <span
                    data-readonly-cell={`${row.id}:${p.id}`}
                    dir="auto"
                    className="block min-h-6 w-full break-words py-1"
                  >
                    {cellText(row, p, locale, fmt.numerals, cellDate)}
                  </span>
                )
              )}
              {p.type !== 'title' &&
                p.type !== 'formula' &&
                p.type !== 'rollup' &&
                !propertySpec(p.type).readOnly &&
                (inlineControl(p) ? (
                  <DatabaseCellEditor
                    key={`${row.updatedAt}:${p.id}`}
                    row={row}
                    property={p}
                    t={t}
                    relationTargets={
                      p.config.relationId ? relationChoices[p.config.relationId] : undefined
                    }
                    commit={(v) => edit(row.id, p.id, v)}
                  />
                ) : editing?.rowId === row.id && editing.propertyId === p.id ? (
                  <DatabaseCellEditor
                    key={`${row.updatedAt}:${p.id}`}
                    row={row}
                    property={p}
                    t={t}
                    relationTargets={
                      p.config.relationId ? relationChoices[p.config.relationId] : undefined
                    }
                    active
                    onDone={() => setEditing(null)}
                    commit={(v) => edit(row.id, p.id, v)}
                  />
                ) : (
                  <button
                    type="button"
                    className={`block min-h-6 w-full text-start ${
                      settings.wrapCells ? 'whitespace-pre-wrap break-words' : 'truncate'
                    }`}
                    dir="auto"
                    aria-label={t('database.cell.label', {
                      name: p.name,
                      row: row.title || t('database.presentation.untitled'),
                    })}
                    onClick={() => setEditing({ rowId: row.id, propertyId: p.id })}
                  >
                    {p.type === 'relation'
                      ? (() => {
                          const value = cellValue(row, p)
                          return (
                            <>
                              {relationLabels(value, rowTitles)
                                .map((ref) => ref.label || t('database.views.relationMissing'))
                                .join(', ')}
                            </>
                          )
                        })()
                      : p.type === 'files' ? (
                        <FilesCell value={cellValue(row, p)} files={workspaceFiles} t={t} />
                      ) : (
                        cellText(row, p, locale, fmt.numerals, cellDate)
                      )}
                  </button>
                ))}
              {(p.type === 'url' || p.type === 'email') &&
                (() => {
                  // The target and the warning come from the link rules in core (DBS-016); the
                  // screen never builds a link from the stored text itself.
                  const link = cellLink(row, p)
                  if (link.href)
                    return (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        data-link-cell={`${row.id}:${p.id}`}
                        aria-label={link.href}
                        className="inline-block min-h-6 px-1 text-sm underline"
                      >
                        {'\u2197'}
                      </a>
                    )
                  if (link.warning)
                    return (
                      <p
                        data-link-warning={`${row.id}:${p.id}`}
                        className="text-xs text-amber-800 dark:text-amber-300"
                      >
                        {linkWarningMessage(link.warning, locale === 'ar' ? 'ar' : 'en')}
                      </p>
                    )
                  return null
                })()}
              {p.type === 'relation' &&
                (() => {
                  const value = cellValue(row, p)
                  const live = new Set(rowTitles.keys())
                  const danglingIds = danglingRelations(value, live)
                  const targets = relationTargets(value).filter((id) => live.has(id))
                  if (danglingIds.length === 0 && targets.length === 0) return null
                  return (
                    <div className="mt-0.5 flex flex-wrap items-center gap-1">
                      {danglingIds.length > 0 && (
                        <>
                          <span
                            data-testid="relation-dangling-badge"
                            className="inline-block rounded-full bg-amber-100 px-1.5 text-xs text-amber-900"
                            title={t('database.views.relationDangling', {
                              count: danglingIds.length,
                            })}
                          >
                            {danglingIds.length}
                          </span>
                          <DatabaseDanglingRepair
                            databaseId={database.id}
                            workspaceId={database.workspaceId}
                            rowId={row.id}
                            propertyId={p.id}
                            dangling={danglingIds}
                            choices={
                              p.config.relationId
                                ? (relationChoices[p.config.relationId] ?? [])
                                : []
                            }
                            onRepaired={(next) => {
                              // The route already wrote the repair; reload so every cell and the
                              // badge read the stored value instead of a local guess.
                              if (changed) changed()
                              else void edit(row.id, p.id, next)
                            }}
                            t={t}
                          />
                        </>
                      )}
                      {targets.length > 0 && (
                        <DatabaseRelationSourcesToggle
                          databaseId={database.id}
                          workspaceId={database.workspaceId}
                          propertyId={p.id}
                          targets={targets}
                          titleOf={(id) => rowTitles.get(id) ?? ''}
                          t={t}
                        />
                      )}
                    </div>
                  )
                })()}
            </div>
            {grid.enabled &&
              anchor?.rowId === row.id &&
              anchor.propertyId === p.id &&
              p.type !== 'title' && (
                <button
                  type="button"
                  data-testid="fill-handle"
                  tabIndex={-1}
                  aria-hidden="true"
                  title={t('database.grid.handleHelp')}
                  className="absolute bottom-0 end-0 z-20 h-6 w-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 cursor-crosshair touch-none rounded-sm border border-neutral-500 bg-white dark:bg-neutral-950"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId)
                  }}
                  onPointerMove={(e) => {
                    if (!(e.buttons & 1)) return
                    const hit = document
                      .elementFromPoint(e.clientX, e.clientY)
                      ?.closest<HTMLElement>('[data-cell]')
                    setDragTarget(
                      hit
                        ? {
                            rowId: hit.dataset.rowId!,
                            propertyId: hit.dataset.propertyId!,
                          }
                        : null,
                    )
                  }}
                  onPointerUp={(e) => {
                    const target = dragTarget
                    setDragTarget(null)
                    if (target) grid.fill(anchor, target, e.altKey)
                  }}
                  onKeyDown={(e) => {
                    // Keyboard fill: one step per arrow press, Alt counts numbers up.
                    const i = result.rows.findIndex((x) => x.id === row.id)
                    const j = columns.findIndex((c) => c.property.id === p.id)
                    if (e.key === 'ArrowDown' && result.rows[i + 1]) {
                      e.preventDefault()
                      grid.fill(
                        anchor,
                        { rowId: result.rows[i + 1].id, propertyId: p.id },
                        e.altKey,
                      )
                    } else if (e.key === 'ArrowRight' && columns[j + 1]) {
                      e.preventDefault()
                      grid.fill(
                        anchor,
                        { rowId: row.id, propertyId: columns[j + 1].property.id },
                        e.altKey,
                      )
                    }
                  }}
                />
              )}
          </td>
        )
      })}
      <td className="min-w-40 border-b border-neutral-200 align-top dark:border-neutral-700">
        <div className="overflow-auto p-2" style={{ height: rowHeight - 1 }}>
          <details className="min-w-0">
            <summary className="min-h-11 cursor-pointer rounded border px-3 py-2 text-sm">
              {t('database.presentation.trash')}
            </summary>
            <p className="py-2 text-xs">{t('database.presentation.confirmTrash')}</p>
            <button
              className="min-h-11 rounded border px-3 py-2 text-sm"
              onClick={() => void trash(row.id)}
            >
              {t('database.presentation.trash')}
            </button>
            <button
              className="ms-2 min-h-11 rounded border px-3 py-2 text-sm"
              onClick={() => void copyRowLink(row)}
            >
              {t('database.grid.copyLink')}
            </button>
            {linkNotice?.rowId === row.id && (
              <p className="py-2 text-xs break-all" role="status" dir="auto">
                {linkNotice.text}
              </p>
            )}
          </details>
        </div>
      </td>
    </tr>
  )
  return (
    <MotionSurface id="databases.table" as="section" className="min-w-0">
      <p className="mb-2 text-xs">
        {t('database.presentation.fixed')} {t('database.presentation.mobilePins')}
      </p>
      <div
        ref={viewport}
        data-testid="database-table-viewport"
        className="max-h-[480px] max-w-full overflow-auto rounded-xl border border-neutral-300 dark:border-neutral-600"
        onScroll={(e) => setTop(e.currentTarget.scrollTop)}
        onPaste={(e) => grid.onPaste(e, anchor)}
        onCopy={onCopy}
      >
        <table
          role="grid"
          aria-rowcount={(groupedRows ? groupedRows.length : result.rows.length) + 1}
          aria-colcount={columns.length + 1}
          aria-multiselectable={selectWindow ? true : undefined}
          className="table-fixed border-separate border-spacing-0 text-start text-sm"
          style={{ width: columns.reduce((n, c) => n + c.width, 0) + 160 }}
          onKeyDown={onGridKeyDown}
        >
          <caption className="sr-only">
            {database.title} {t('database.presentation.rows')}
          </caption>
          <thead className="sticky top-0 z-30 bg-neutral-100 dark:bg-neutral-900">
            <tr role="row" aria-rowindex={1}>
              {columns.map((column, index) => (
                <th
                  key={column.property.id}
                  scope="col"
                  role="columnheader"
                  aria-colindex={index + 1}
                  aria-sort={ariaSort(column.property.id)}
                  style={columnStyle(column)}
                  className={`${column.pinned ? 'z-20 md:sticky ' : ''}h-[52px] overflow-hidden border-b bg-neutral-100 px-2 text-start dark:bg-neutral-900`}
                >
                  {column.property.type === 'title' && selectWindow && (
                    <DatabaseCheckbox
                      className="me-2"
                      aria-label={selectionLabel}
                      checked={
                        result.rows.length > 0 && result.rows.every((r) => selected.includes(r.id))
                      }
                      mixed={
                        result.rows.some((r) => selected.includes(r.id)) &&
                        !result.rows.every((r) => selected.includes(r.id))
                      }
                      onChange={(e) => selectWindow(e.target.checked)}
                    />
                  )}
                  <bdi>{column.property.name}</bdi>
                </th>
              ))}
              <th role="columnheader" aria-colindex={columns.length + 1} className="min-w-40 px-2">
                {t('database.presentation.actions')}
              </th>
            </tr>
          </thead>
          <tbody>
            {!groupedRows && before > 0 && (
              <tr aria-hidden="true">
                <td
                  colSpan={columns.length + 1}
                  style={{ height: before, padding: 0, border: 0 }}
                />
              </tr>
            )}
            {groupedRows
              ? groupedRows.map((item, index) =>
                  item.kind === 'group' ? (
                    <tr
                      key={`g:${groupId(item.key)}`}
                      role="row"
                      aria-rowindex={index + 2}
                      className="bg-neutral-50 dark:bg-neutral-900"
                    >
                      <th
                        scope="colgroup"
                        role="gridcell"
                        aria-colindex={1}
                        colSpan={columns.length + 1}
                        className="border-b border-neutral-200 px-2 text-start dark:border-neutral-700"
                      >
                        {selectGroup && selectionLabel && item.count > 0 && (
                          // The group's own select-all sits in the header row with the disclosure
                          // button, and reads as partly selected while only some rows are.
                          <DatabaseCheckbox
                            className="me-2"
                            aria-label={`${selectionLabel}: ${item.label}`}
                            checked={groupRowIds(item.key).every((id) => selected.includes(id))}
                            mixed={
                              groupRowIds(item.key).some((id) => selected.includes(id)) &&
                              !groupRowIds(item.key).every((id) => selected.includes(id))
                            }
                            onChange={(e) => selectGroup(groupRowIds(item.key), e.target.checked)}
                          />
                        )}
                        <button
                          type="button"
                          aria-expanded={!collapsed.includes(groupId(item.key))}
                          className="min-h-11 py-2 text-sm font-medium"
                          onClick={() =>
                            setCollapsed((keys) =>
                              keys.includes(groupId(item.key))
                                ? keys.filter((k) => k !== groupId(item.key))
                                : [...keys, groupId(item.key)],
                            )
                          }
                        >
                          <span aria-hidden="true">
                            {collapsed.includes(groupId(item.key)) ? '\u25B8' : '\u25BE'}{' '}
                          </span>
                          <bdi>{item.label}</bdi> ({item.count})
                        </button>
                        {canAddToGroup && (
                          <button
                            type="button"
                            className="ms-2 min-h-11 rounded border border-neutral-300 px-2 py-1 text-xs dark:border-neutral-600"
                            onClick={() => addToGroup(item.key)}
                          >
                            {t('database.grid.addRow')}
                          </button>
                        )}
                      </th>
                    </tr>
                  ) : (
                    renderRow(item.row, index, 'g:')
                  ),
                )
              : result.rows.slice(start, end).map((row, index) => renderRow(row, start + index))}
            {!groupedRows && after > 0 && (
              <tr aria-hidden="true">
                <td colSpan={columns.length + 1} style={{ height: after, padding: 0, border: 0 }} />
              </tr>
            )}
            {!result.rows.length && (
              <tr role="row" aria-rowindex={2}>
                <td role="gridcell" aria-colindex={1} colSpan={columns.length + 1} className="p-6">
                  {t('database.presentation.empty')}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {grid.panel}
    </MotionSurface>
  )
}

/**
 * A button property's cell (DBS-190). The address resolves at render time, so an unsafe or
 * incomplete template shows a disabled button instead of a control that fails on click. Actions
 * that need an automation or a row template stay disabled: nothing in this tree runs them yet, and
 * a button that looks live and does nothing is worse than one that says so.
 */
function ButtonCell({
  property,
  row,
  database,
  locale,
  t,
}: {
  property: DatabaseProperty
  row: DatabaseRow
  database: DatabaseState
  locale: string
  t: (key: string) => string
}) {
  const { ask, confirmDialog } = useConfirm()
  const label = property.config.label?.trim() || property.name
  const action = property.config.action
  let url: string | null = null
  if (action === 'open_url') {
    try {
      url = resolveButtonRun(property, database.properties, row, {}, locale).url ?? null
    } catch {
      url = null
    }
  }
  const confirm = property.config.confirm
  const blocked = url === null
  return (
    <>
      <button
        type="button"
        data-button-cell={`${row.id}:${property.id}`}
        disabled={blocked}
        title={blocked ? t('database.button.unavailable') : undefined}
        aria-label={blocked ? `${label} - ${t('database.button.unavailable')}` : label}
        onClick={async () => {
          if (!url) return
          if (confirm && !(await ask({ title: confirm }))) return
          window.open(url, '_blank', 'noopener,noreferrer')
        }}
        className="mt-1 inline-flex max-w-full items-center truncate rounded-md border border-neutral-300 bg-white px-2 py-0.5 text-xs font-medium text-neutral-800 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
      >
        {label}
      </button>
      {confirmDialog}
    </>
  )
}
