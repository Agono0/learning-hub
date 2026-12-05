import React, { type CSSProperties, type ReactNode } from 'react'
import {
  isPartInstance,
  readPartInstanceProps,
  resolveNodeBindings,
  resolveNodeStyle,
  resolvedToCss,
  type TemplateDocument,
  languageDirection,
  type TemplateNode,
  type Value,
} from '@learning-hub/core/template-doc'
import { InputWidget, type InputBinding } from './InputWidgets'
import { parseTable } from '@learning-hub/core/template-runtime'
import {
  isHiddenAt,
  motionClass,
  motionStyle,
  propValue,
  readNodeActions,
  readNodeMotion,
  type NodeAction,
  type SourceResult,
} from '@learning-hub/core/template-runtime'
import './template-runtime-lane-catalogs'

/** kebab-case declaration names become React style keys. Custom properties are never produced. */
export function cssToStyle(css: Record<string, string>): CSSProperties {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(css)) {
    if (k.startsWith('--')) continue
    out[k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())] = v
  }
  return out as CSSProperties
}

export interface TemplateRenderProps {
  doc: TemplateDocument
  /** Container width in CSS px. It picks the breakpoints, as it will for a learner. */
  width: number
  pageId?: string
  /** Builder only: highlights the selection and makes nodes selectable. */
  selectedId?: string | null
  onSelect?: (id: string) => void
  /** Localizer for the few strings a widget draws itself. */
  t: (key: string, values?: Record<string, string | number>) => string
  /** Set when the viewer asked for less motion; presets then draw their final state. */
  reducedMotion?: boolean
  /** Learner mode: run a node's tap action (VTB-320). Absent in the builder preview. */
  onRunAction?: (nodeId: string, action: NodeAction) => void
  /** Data a learner's page may read; bindings evaluate against it (VTB-140). */
  data?: {
    variables?: Record<string, Value>
    source?: (id: string, args: Record<string, string | number | boolean>) => SourceResult
    formatNumber?: (n: number, kind: 'number' | 'percent') => string
    formatDate?: (iso: string) => string
  }
  /** Builder only: mark nodes whose binding fell back, with the error code (rule 6). */
  showBindingErrors?: boolean
  /** Learner values of the input widgets. Without `onChange` the widgets draw read only. */
  inputs?: InputBinding
}

const TONE: Record<string, string> = {
  info: 'border-sky-500/30 bg-sky-500/10',
  success: 'border-emerald-500/30 bg-emerald-500/10',
  warning: 'border-amber-500/30 bg-amber-500/10',
}

function Widget({
  node,
  t,
  bound,
  inputs,
  children,
}: {
  node: TemplateNode
  t: TemplateRenderProps['t']
  inputs?: InputBinding
  /** Bound props win over the node's own values (VTB-140). */
  bound?: Record<string, unknown>
  children: ReactNode
}) {
  const p = (name: string) =>
    bound && name in bound ? bound[name] : propValue(node.kind, node.props, name)
  switch (node.kind) {
    case 'box':
      return (
        <div
          style={{
            display: 'flex',
            flexDirection: p('direction') as 'row',
            gap: p('gap') as number,
            flexWrap: 'wrap',
          }}
        >
          {children}
        </div>
      )
    case 'stack':
      return <div style={{ display: 'grid', gap: p('gap') as number }}>{children}</div>
    case 'columns':
      return (
        <div
          style={{
            display: 'grid',
            gap: p('gap') as number,
            gridTemplateColumns: `repeat(${p('count') as number}, minmax(0, 1fr))`,
          }}
        >
          {children}
        </div>
      )
    case 'divider':
      return <hr className="border-neutral-200 dark:border-(--hub-border)" />
    case 'spacer':
      return <div aria-hidden style={{ height: p('size') as number }} />
    case 'heading': {
      const level = Math.min(4, Math.max(1, p('level') as number))
      const Tag = `h${level}` as 'h1'
      const size = ['text-3xl', 'text-2xl', 'text-xl', 'text-lg'][level - 1]
      return (
        <Tag dir="auto" className={`${size} font-semibold tracking-tight text-strong`}>
          {p('text') as string}
        </Tag>
      )
    }
    case 'text':
      return (
        <p dir="auto" className="whitespace-pre-wrap text-sm leading-relaxed">
          {p('text') as string}
        </p>
      )
    case 'callout':
      return (
        <div
          dir="auto"
          role="note"
          className={`rounded-2xl border px-4 py-3 text-sm ${TONE[p('tone') as string] ?? TONE.info}`}
        >
          {p('text') as string}
        </div>
      )
    case 'list': {
      const items = (p('items') as string).split('\n').filter((s) => s.trim() !== '')
      const Tag = p('ordered') === true ? 'ol' : 'ul'
      return (
        <Tag
          dir="auto"
          className={`${Tag === 'ol' ? 'list-decimal' : 'list-disc'} space-y-1 ps-5 text-sm`}
        >
          {items.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </Tag>
      )
    }
    case 'dueCount':
      // No learner data in a preview: show the empty state, never a zero that looks like a result.
      return (
        <div className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) px-4 py-3">
          <div dir="auto" className="text-xs font-medium text-tertiary">
            {p('caption') as string}
          </div>
          <div className="pt-1 text-sm text-tertiary">{t('template.widget.dueCount.empty')}</div>
        </div>
      )
    case 'table': {
      const table = parseTable(String(p('rows') ?? ''), p('header') === true)
      if (table.rows.length === 0 && !table.header)
        return <div className="text-sm text-tertiary">{t('template.widget.table.empty')}</div>
      return (
        <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-(--hub-border)">
          <table className="w-full text-sm">
            {table.header && (
              <thead>
                <tr className="border-b border-neutral-200 dark:border-(--hub-border) text-start">
                  {table.header.map((cell, i) => (
                    <th
                      key={i}
                      scope="col"
                      dir="auto"
                      className="px-3 py-2 text-start font-medium text-strong"
                    >
                      {cell}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {table.rows.map((row, r) => (
                <tr
                  key={r}
                  className="border-b border-neutral-200 dark:border-(--hub-border) last:border-0"
                >
                  {row.map((cell, c) => (
                    <td key={c} dir="auto" className="px-3 py-2 text-secondary">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {table.truncated && (
            <div className="px-3 py-1.5 text-xs text-tertiary">
              {t('template.widget.table.truncated')}
            </div>
          )}
        </div>
      )
    }
    case 'streak':
    case 'examCountdown':
    case 'levelBadge': {
      const value = Number(
        p(node.kind === 'streak' ? 'value' : node.kind === 'examCountdown' ? 'days' : 'level'),
      )
      return (
        <div className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) px-4 py-3">
          <div dir="auto" className="text-xs font-medium text-tertiary">
            {p('caption') as string}
          </div>
          <div className="pt-0.5 text-lg font-medium tabular-nums text-strong">
            {value > 0 ? (
              value
            ) : (
              <span className="text-sm text-tertiary">{t('template.widget.noData')}</span>
            )}
          </div>
        </div>
      )
    }
    case 'progressRing':
    case 'accuracyChart': {
      const value = Math.max(0, Math.min(100, Number(p('value'))))
      const bar =
        node.kind === 'progressRing' ? (
          <div
            role="img"
            aria-label={t('template.widget.progress', { percent: value })}
            className="mt-1 h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-(--hub-panel-2)"
          >
            <div className="h-full rounded-full bg-(--ac-mid)" style={{ width: `${value}%` }} />
          </div>
        ) : (
          <div
            role="img"
            aria-label={t('template.widget.progress', { percent: value })}
            className="mt-1 h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-(--hub-panel-2)"
          >
            <div className="h-full rounded-full bg-(--ac-deep)" style={{ width: `${value}%` }} />
          </div>
        )
      return (
        <div className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) px-4 py-3">
          <div className="flex items-baseline justify-between gap-2">
            <span dir="auto" className="text-xs font-medium text-tertiary">
              {p('caption') as string}
            </span>
            <span className="text-sm font-medium tabular-nums text-strong">
              {value > 0 ? `${value}%` : ''}
            </span>
          </div>
          {value > 0 ? (
            bar
          ) : (
            <div className="pt-1 text-sm text-tertiary">{t('template.widget.noData')}</div>
          )}
        </div>
      )
    }
    case 'heatmap':
      return (
        <div className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) px-4 py-3">
          <div dir="auto" className="text-xs font-medium text-tertiary">
            {p('caption') as string}
          </div>
          <div className="pt-1 text-sm text-tertiary">{t('template.widget.heatmap.empty')}</div>
        </div>
      )
    case 'image':
      // Assets are the only image source (VTB-310 rule 8); without one, the alt text stands in.
      return (
        <figure className="space-y-1">
          <div
            role="img"
            aria-label={(p('alt') as string) || t('template.widget.image.empty')}
            className="flex min-h-24 items-center justify-center rounded-2xl border border-dashed border-neutral-200 dark:border-(--hub-border) px-4 py-6 text-xs text-tertiary"
          >
            {t('template.widget.image.empty')}
          </div>
          {(p('caption') as string) && (
            <figcaption dir="auto" className="text-xs text-tertiary">
              {p('caption') as string}
            </figcaption>
          )}
        </figure>
      )
    case 'quote':
      return (
        <blockquote className="border-s-2 border-neutral-300 dark:border-(--hub-border-strong) ps-3">
          <p dir="auto" className="text-sm italic text-secondary">
            {p('text') as string}
          </p>
          {(p('source') as string) && (
            <footer dir="auto" className="pt-1 text-xs text-tertiary">
              {p('source') as string}
            </footer>
          )}
        </blockquote>
      )
    case 'link': {
      const url = p('url') as string
      return (
        <span
          dir="auto"
          className="inline-flex items-center gap-1 rounded-xl text-sm text-(--ac-mid) underline underline-offset-2"
          title={url || undefined}
        >
          {p('label') as string}
          {!url && <span className="text-xs text-tertiary">{t('template.widget.link.empty')}</span>}
        </span>
      )
    }
    case 'icon': {
      const name = p('name') as string
      const glyph =
        name === 'book'
          ? '📖'
          : name === 'clock'
            ? '⏱'
            : name === 'check'
              ? '✓'
              : name === 'leaf'
                ? '🌿'
                : '✦'
      return (
        <span role="img" aria-label={t(`template.prop.icon.${name}`)} className="text-lg">
          {glyph}
        </span>
      )
    }
    case 'reviewButton':
      return (
        <div className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) bg-neutral-100/70 px-4 dark:bg-(--hub-panel-2)/40 py-3">
          <div className="text-sm font-medium text-strong">{p('label') as string}</div>
          <div dir="auto" className="pt-0.5 text-xs text-tertiary">
            {(p('caption') as string) || t('template.widget.reviewButton.empty')}
          </div>
        </div>
      )
    case 'deckList':
      return (
        <div className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) px-4 py-3">
          <div dir="auto" className="text-xs font-medium text-tertiary">
            {p('caption') as string}
          </div>
          <div className="pt-1 text-sm text-tertiary">{t('template.widget.deckList.empty')}</div>
        </div>
      )
    case 'cardPreview':
      return (
        <div className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) px-4 py-3">
          <div dir="auto" className="text-sm font-medium text-strong">
            {p('front') as string}
          </div>
          <div
            dir="auto"
            className="pt-1 border-t border-neutral-200 dark:border-(--hub-border) mt-2 text-sm text-secondary"
          >
            {p('back') as string}
          </div>
        </div>
      )
    case 'studyTimer':
      return (
        <div className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) px-4 py-3">
          <div className="text-lg font-medium text-strong tabular-nums">
            {t('template.widget.studyTimer.minutes', { minutes: p('minutes') as number })}
          </div>
          <div dir="auto" className="pt-0.5 text-xs text-tertiary">
            {p('caption') as string}
          </div>
        </div>
      )
    case 'blueprintRunner':
      return (
        <div className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) px-4 py-3">
          <div dir="auto" className="text-sm font-medium text-strong">
            {(p('blueprint') as string) || t('template.widget.blueprintRunner.empty')}
          </div>
          <div dir="auto" className="pt-0.5 text-xs text-tertiary">
            {p('caption') as string}
          </div>
        </div>
      )
    case 'courseOutline': {
      const lines = (p('items') as string)
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
      if (lines.length === 0)
        return (
          <div className="text-sm text-tertiary">{t('template.widget.courseOutline.empty')}</div>
        )
      return (
        <ol className="space-y-1.5">
          {lines.map((l, i) => (
            <li key={i} dir="auto" className="flex gap-2 text-sm text-secondary">
              <span className="tabular-nums text-tertiary">{i + 1}.</span>
              <span>{l}</span>
            </li>
          ))}
        </ol>
      )
    }
    case 'noteField':
    case 'checklist':
    case 'choice':
    case 'reflectionPrompt':
    case 'confidenceRating':
      return <InputWidget nodeId={node.id} kind={node.kind} props={p} inputs={inputs} t={t} />
    default:
      return (
        <div className="rounded-xl border border-dashed border-neutral-200 dark:border-(--hub-border) px-3 py-2 text-xs text-tertiary">
          {node.kind}
        </div>
      )
  }
}

/** Draws one page of a template. Pure: no network, no learner data, no code from the document. */
export function TemplateRender({
  doc,
  width,
  pageId,
  selectedId,
  onSelect,
  t,
  reducedMotion = false,
  onRunAction,
  data,
  showBindingErrors = false,
  inputs,
}: TemplateRenderProps) {
  const page = doc.pages.find((p) => p.id === pageId) ?? doc.pages[0]
  if (!page) return null
  // The template's own language picks the page direction, so an Arabic template previews
  // mirrored in the builder and for the learner (VTB-220).
  const env = {
    variables: data?.variables ?? {},
    source: data?.source ?? (() => ({ status: 'error' }) as SourceResult),
    formatNumber: data?.formatNumber,
    formatDate: data?.formatDate,
  }
  const seen = new Set<string>()
  /** Instance overrides and slot fills in force while drawing inside a part (VTB-150). */
  interface PartScope {
    overrides: Record<string, Record<string, unknown>>
    slots: Record<string, string[]>
    depth: number
  }
  const draw = (id: string, scope?: PartScope): ReactNode => {
    const node = doc.nodes[id]
    if (!node || seen.has(id) || isHiddenAt(doc, id, width)) return null
    seen.add(id)
    const props = scope?.overrides[id] ? { ...node.props, ...scope.overrides[id] } : node.props
    const style = cssToStyle(resolvedToCss(resolveNodeStyle(doc, id, { width })))
    const tapAction = onRunAction
      ? readNodeActions(node.actions).find((a: NodeAction) => a.event === 'tap')
      : undefined
    const motion = readNodeMotion(node.motion)
    const motionClasses = motionClass(motion, reducedMotion)
    const motionInline = motionStyle(motion, reducedMotion)
    const selected = selectedId === id
    // A failed binding draws its fallback; only the builder is told why (VTB-140 rule 6).
    const bound = resolveNodeBindings(doc, id, env)
    return (
      <div
        key={id}
        data-node-id={id}
        data-selected={selected || undefined}
        data-binding-error={
          showBindingErrors && Object.keys(bound.errors).length > 0
            ? Object.entries(bound.errors)
                .map(([prop, code]) => `${prop}:${code}`)
                .join(',')
            : undefined
        }
        style={{ ...style, ...motionInline }}
        onClick={
          onSelect
            ? (e) => {
                e.stopPropagation()
                onSelect(id)
              }
            : tapAction && onRunAction
              ? (e) => {
                  e.stopPropagation()
                  onRunAction(id, tapAction)
                }
              : undefined
        }
        role={!onSelect && tapAction && onRunAction ? 'button' : undefined}
        tabIndex={!onSelect && tapAction && onRunAction ? 0 : undefined}
        onKeyDown={
          !onSelect && tapAction && onRunAction
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onRunAction(id, tapAction)
                }
              }
            : undefined
        }
        className={
          [
            onSelect
              ? `rounded-xl outline-2 outline-offset-2 transition-[outline-color] duration-150 motion-reduce:transition-none ${
                  selected
                    ? 'outline-(--ac-mid)'
                    : 'outline-transparent hover:outline-neutral-300 dark:hover:outline-(--hub-border-strong)'
                }`
              : undefined,
            showBindingErrors && Object.keys(bound.errors).length > 0
              ? 'outline-2 outline-dashed outline-amber-500/70'
              : undefined,
            motionClasses,
          ]
            .filter(Boolean)
            .join(' ')
            .trim() || undefined
        }
      >
        {(() => {
          // A slot placeholder draws the page-side nodes the instance put in its slot.
          const fill = scope?.slots[id]
          if (fill && fill.length > 0) return <>{fill.map((f) => draw(f, scope))}</>
          if (isPartInstance(node)) {
            const props = readPartInstanceProps(node)
            const part = props ? doc.parts[props.ref] : undefined
            // Cycles are rejected on save; a depth guard keeps a bad document from hanging here.
            if (!props || !part || (scope?.depth ?? 0) > 16)
              return (
                <div className="rounded-xl border border-dashed border-neutral-200 dark:border-(--hub-border) px-3 py-2 text-xs text-tertiary">
                  {t('template.part.missing')}
                </div>
              )
            return draw(part.root, {
              overrides: props.overrides,
              slots: props.slotFill,
              depth: (scope?.depth ?? 0) + 1,
            })
          }
          return (
            <Widget node={{ ...node, props }} t={t} bound={bound.values} inputs={inputs}>
              {node.children.map((c) => draw(c, scope))}
            </Widget>
          )
        })()}
      </div>
    )
  }
  return <div dir={languageDirection(doc.meta.language)}>{draw(page.root)}</div>
}
