'use client'

/**
 * Inactive-rendering of a mermaid code block in the live preview (PR-A, lane
 * IDE). PR-A adds no dependency, so the diagram renders through the
 * dependency-free subset in core (renderMermaidLite); anything outside the
 * subset falls back to the code with a note. Pure: everything derives from
 * the block's own code.
 */
import React, { useMemo } from 'react'
import {
  renderMermaidLite,
  type MermaidFlowchart,
  type MermaidSequence,
} from '@learning-hub/core/blocks/mermaid-lite'
import { useStoredSetting } from '@/lib/settings-store'
import type { BlockRenderProps } from '../contract'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../../pages-lane-catalogs'

const SVG_FONT = '11px system-ui, sans-serif'

function FlowchartSvg({ model }: { model: MermaidFlowchart }) {
  return (
    <svg
      viewBox={`0 0 ${model.width} ${model.height}`}
      // A tall flowchart is drawn at its own aspect ratio; the cap keeps a three-node column from
      // filling a page at 1280 while the width still follows the column.
      className="mx-auto h-auto max-h-[28rem] w-full"
      role="presentation"
    >
      <defs>
        <marker
          id="lh-mm-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 9 5 L 0 9 z" fill="currentColor" />
        </marker>
      </defs>
      {model.edges.map((e, i) => {
        const [p1, p2] = e.points
        const midX = (p1.x + p2.x) / 2
        const midY = (p1.y + p2.y) / 2
        return (
          <g key={i}>
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="currentColor"
              strokeWidth={e.style === 'thick' ? 2.5 : 1.25}
              strokeDasharray={e.style === 'dotted' ? '5 4' : undefined}
              markerEnd="url(#lh-mm-arrow)"
            />
            {e.label !== null && (
              <text
                x={midX}
                y={midY - 4}
                textAnchor="middle"
                style={{ font: SVG_FONT, unicodeBidi: 'plaintext' }}
                fill="currentColor"
              >
                {e.label}
              </text>
            )}
          </g>
        )
      })}
      {model.nodes.map((n) => (
        <g key={n.id}>
          {n.shape === 'diamond' ? (
            <polygon
              points={`${n.x + n.w / 2},${n.y} ${n.x + n.w},${n.y + n.h / 2} ${n.x + n.w / 2},${n.y + n.h} ${n.x},${n.y + n.h / 2}`}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.25}
            />
          ) : (
            <rect
              x={n.x}
              y={n.y}
              width={n.w}
              height={n.h}
              rx={n.shape === 'rounded' ? n.h / 2 : 4}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.25}
            />
          )}
          <text
            x={n.x + n.w / 2}
            y={n.y + n.h / 2}
            textAnchor="middle"
            dominantBaseline="central"
            style={{ font: SVG_FONT, unicodeBidi: 'plaintext' }}
            fill="currentColor"
          >
            {n.label}
          </text>
        </g>
      ))}
    </svg>
  )
}

function SequenceSvg({ model }: { model: MermaidSequence }) {
  const top = 16
  const actorH = 32
  const bottom = model.height - 16
  const byId = new Map(model.actors.map((a) => [a.id, a]))
  return (
    <svg
      viewBox={`0 0 ${model.width} ${model.height}`}
      // A tall flowchart is drawn at its own aspect ratio; the cap keeps a three-node column from
      // filling a page at 1280 while the width still follows the column.
      className="mx-auto h-auto max-h-[28rem] w-full"
      role="presentation"
    >
      <defs>
        <marker
          id="lh-mm-sarrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 9 5 L 0 9 z" fill="currentColor" />
        </marker>
      </defs>
      {model.actors.map((a) => (
        <g key={a.id}>
          <rect
            x={a.x - a.w / 2}
            y={top}
            width={a.w}
            height={actorH}
            rx={4}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.25}
          />
          <text
            x={a.x}
            y={top + actorH / 2}
            textAnchor="middle"
            dominantBaseline="central"
            style={{ font: SVG_FONT, unicodeBidi: 'plaintext' }}
            fill="currentColor"
          >
            {a.label}
          </text>
          <line
            x1={a.x}
            y1={top + actorH}
            x2={a.x}
            y2={bottom}
            stroke="currentColor"
            strokeWidth={1}
            strokeDasharray="4 4"
            opacity={0.5}
          />
        </g>
      ))}
      {model.messages.map((m, i) => {
        const from = byId.get(m.from)!
        const to = byId.get(m.to)!
        const self = m.from === m.to
        const dashed = m.style === 'dotted-arrow' || m.style === 'dotted-line'
        const arrow = m.style === 'solid-arrow' || m.style === 'dotted-arrow'
        return (
          <g key={i}>
            {self ? (
              <path
                d={`M ${from.x} ${m.y} h 28 v 14 h -28`}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.25}
                strokeDasharray={dashed ? '5 4' : undefined}
                markerEnd={arrow ? 'url(#lh-mm-sarrow)' : undefined}
              />
            ) : (
              <line
                x1={from.x}
                y1={m.y}
                x2={to.x}
                y2={m.y}
                stroke="currentColor"
                strokeWidth={1.25}
                strokeDasharray={dashed ? '5 4' : undefined}
                markerEnd={arrow ? 'url(#lh-mm-sarrow)' : undefined}
              />
            )}
            <text
              x={self ? from.x + 34 : (from.x + to.x) / 2}
              y={m.y - 5}
              textAnchor={self ? 'start' : 'middle'}
              style={{ font: SVG_FONT, unicodeBidi: 'plaintext' }}
              fill="currentColor"
            >
              {m.text}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function MermaidBlock({ meta, activate }: BlockRenderProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const model = useMemo(
    () => (meta.kind === 'mermaid' ? renderMermaidLite(meta.code) : null),
    [meta],
  )
  if (meta.kind !== 'mermaid' || model === null) return null
  if (model.kind === 'unsupported') {
    return (
      <div
        onClick={activate}
        data-a11y-pointer-shortcut="the editor textarea is the keyboard path into this block"
        className="cursor-text rounded-xl border border-neutral-300 px-3 py-2 dark:border-(--hub-border)"
      >
        <p className="mb-1 text-xs text-tertiary">{t('editor.render.mermaid.unsupported')}</p>
        <pre className="overflow-x-auto text-xs" dir="ltr">
          <code>{meta.code}</code>
        </pre>
      </div>
    )
  }
  return (
    <div
      role="img"
      aria-label={t('editor.render.mermaid.diagram')}
      onClick={activate}
      data-a11y-pointer-shortcut="the editor textarea is the keyboard path into this block"
      dir="ltr"
      className="cursor-text rounded-xl border border-neutral-300 px-3 py-2 text-body dark:border-(--hub-border)"
    >
      {model.kind === 'flowchart' ? <FlowchartSvg model={model} /> : <SequenceSvg model={model} />}
    </div>
  )
}

export default MermaidBlock
