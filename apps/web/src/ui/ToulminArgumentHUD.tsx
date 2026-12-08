'use client'

import { formatAppPercent } from '@/lib/format'
import React, { useState } from 'react'
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Flame,
  Lightbulb,
  Plus,
  Scale,
  Shield,
  Sparkles,
} from 'lucide-react'
import {
  evaluateToulminGraph,
  type ToulminArgumentGraph,
  type ToulminNodeType,
} from '@learning-hub/core/dialectic'
import { cx } from './cx'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lane-catalogs/subsets/src-ui--s57-hud-keys'

export interface ToulminArgumentHUDProps {
  graph: ToulminArgumentGraph
  onAddNode?: (type: ToulminNodeType) => void
  onChallengeNode?: (nodeId: string) => void
  onExportCards?: () => void
  className?: string
}

/**
 * The node words as keys the surface generator can see: it resolves a literal map
 * bound to a name containing `KEY` and cannot resolve `t(meta.label)`, which is why
 * these twelve painted as keys. The meta object keeps the colour, badge and icon.
 */
const NODE_LABEL_KEYS: Record<ToulminNodeType, string> = {
  claim: 's57.toulminhud.01',
  ground: 's57.toulminhud.03',
  warrant: 's57.toulminhud.05',
  backing: 's57.toulminhud.07',
  qualifier: 's57.toulminhud.09',
  rebuttal: 's57.toulminhud.11',
}

const NODE_HINT_KEYS: Record<ToulminNodeType, string> = {
  claim: 's57.toulminhud.02',
  ground: 's57.toulminhud.04',
  warrant: 's57.toulminhud.06',
  backing: 's57.toulminhud.08',
  qualifier: 's57.toulminhud.10',
  rebuttal: 's57.toulminhud.12',
}

const NODE_TYPE_META: Record<
  ToulminNodeType,
  { color: string; badge: string; icon: React.ReactNode }
> = {
  claim: {
    color: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
    badge: 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-300',
    icon: <Sparkles className="h-3 w-3" />,
  },
  ground: {
    color: 'border-emerald-500/40 bg-emerald-500/10 text-status-success-text',
    badge: 'bg-emerald-500/20 text-status-success-text',
    icon: <CheckCircle2 className="h-3 w-3" />,
  },
  warrant: {
    color: 'border-amber-500/40 bg-amber-500/10 text-status-warning-text',
    badge: 'bg-amber-500/20 text-status-warning-text',
    icon: <Scale className="h-3 w-3" />,
  },
  backing: {
    color: 'border-sky-500/40 bg-sky-500/10 text-status-info-text',
    badge: 'bg-sky-500/20 dark:bg-transparent text-status-info-text',
    icon: <Shield className="h-3 w-3" />,
  },
  qualifier: {
    color: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
    badge: 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-300',
    icon: <Lightbulb className="h-3 w-3" />,
  },
  rebuttal: {
    color: 'border-rose-500/40 bg-rose-500/10 text-danger-text',
    badge: 'bg-rose-500/20 dark:bg-transparent text-danger-text',
    icon: <AlertTriangle className="h-3 w-3" />,
  },
}

export function ToulminArgumentHUD({
  graph,
  onAddNode,
  onChallengeNode,
  onExportCards,
  className,
}: ToulminArgumentHUDProps) {
  const { t } = useAppTranslator()
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [showVulnerabilities, setShowVulnerabilities] = useState(false)

  const evaluation = evaluateToulminGraph(graph)

  const rigorColor =
    evaluation.epistemicRigorScore >= 80
      ? 'text-status-success-text border-emerald-500/30 bg-emerald-500/10'
      : evaluation.epistemicRigorScore >= 50
        ? 'text-status-warning-text border-amber-500/30 bg-amber-500/10'
        : 'text-danger-text border-rose-500/30 bg-rose-500/10'

  return (
    <MotionSurface
      id="hud.toulmin-argument"
      className={cx(
        'relative flex flex-col overflow-hidden rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/90 dark:bg-slate-900/90 shadow-2xl backdrop-blur-xl transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]',
        className,
      )}
    >
      {/* Header telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 dark:border-white/10 px-5 py-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-11 font-bold text-indigo-700 dark:text-indigo-300">
              <Scale className="h-3 w-3" />
              {t('s57.toulminhud.13')}
            </span>
            {evaluation.isBloomLevel6Synthesized && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-11 font-extrabold text-status-success-text animate-pulse">
                <Award className="h-3 w-3 text-status-success-text" />
                {t('s57.toulminhud.14', { n: 6 })}
              </span>
            )}
          </div>
          <h3 className="text-base font-bold text-neutral-900 dark:text-white tracking-tight">
            {graph.topic}
          </h3>
        </div>

        {/* Epistemic Rigor Score Meter */}
        <div className="flex items-center gap-3">
          <div className={cx('flex items-center gap-2 rounded-xl border px-3 py-1.5', rigorColor)}>
            <div className="text-end">
              <span className="text-10 uppercase font-semibold block leading-none opacity-80">
                {t('s57.toulminhud.15')}
              </span>
              <span className="font-mono text-base font-black leading-none">
                {evaluation.epistemicRigorScore}%
              </span>
            </div>
            <div className="h-6 w-1 rounded-full bg-current opacity-30" />
            <span className="text-xs font-semibold">
              {evaluation.epistemicRigorScore >= 80
                ? t('s57.toulminhud.16')
                : evaluation.epistemicRigorScore >= 50
                  ? t('s57.toulminhud.17')
                  : t('s57.toulminhud.18')}
            </span>
          </div>

          {onExportCards && (
            <button
              type="button"
              onClick={onExportCards}
              className="flex min-h-11 items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-900/5 dark:bg-white/5 px-3 py-1.5 text-xs font-semibold text-neutral-800 dark:text-slate-200 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-900/10 dark:hover:bg-white/10 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] shadow-sm"
              title={t('s57.toulminhud.19')}
            >
              <FileText className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>{t('s57.toulminhud.20')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-3 divide-x divide-white/5 border-b border-neutral-200/70 dark:border-white/5 bg-neutral-50/40 dark:bg-slate-950/40 text-center text-xs">
        <div className="p-2.5">
          <span className="text-10 uppercase font-semibold text-faint block mb-0.5">
            {t('s57.toulminhud.21')}
          </span>
          <span className="font-mono text-sm font-bold text-neutral-800 dark:text-slate-200">
            {formatAppPercent(evaluation.groundingRatio)}
          </span>
        </div>
        <div className="p-2.5">
          <span className="text-10 uppercase font-semibold text-faint block mb-0.5">
            {t('s57.toulminhud.22')}
          </span>
          <span className="font-mono text-sm font-bold text-neutral-800 dark:text-slate-200">
            {formatAppPercent(evaluation.warrantBackingRatio)}
          </span>
        </div>
        <div className="p-2.5">
          <span className="text-10 uppercase font-semibold text-faint block mb-0.5">
            {t('s57.toulminhud.23')}
          </span>
          <span className="font-mono text-sm font-bold text-neutral-800 dark:text-slate-200">
            {formatAppPercent(evaluation.rebuttalIntegrity)}
          </span>
        </div>
      </div>

      {/* Interactive Node Matrix */}
      <div className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-11 font-bold uppercase tracking-wider text-faint">
            {t('s57.toulminhud.24', { count: graph.nodes.length })}
          </span>
          {onAddNode && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onAddNode('ground')}
                className="flex min-h-11 items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-11 font-semibold text-status-success-text hover:bg-emerald-500/20 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] h-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
              >
                <Plus className="h-3 w-3" /> {t('s57.toulminhud.25')}
              </button>
              <button
                type="button"
                onClick={() => onAddNode('warrant')}
                className="flex min-h-11 items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-11 font-semibold text-status-warning-text hover:bg-amber-500/20 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] h-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
              >
                <Plus className="h-3 w-3" /> {t('s57.toulminhud.26')}
              </button>
              <button
                type="button"
                onClick={() => onAddNode('rebuttal')}
                className="flex min-h-11 items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-1 text-11 font-semibold text-danger-text hover:bg-rose-500/20 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] h-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
              >
                <Plus className="h-3 w-3" /> {t('s57.toulminhud.27')}
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {graph.nodes.map((node) => {
            const meta = NODE_TYPE_META[node.type]
            const isSelected = selectedNodeId === node.id
            return (
              <div
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    e.currentTarget.click()
                  }
                }}
                key={node.id}
                onClick={() => setSelectedNodeId(isSelected ? null : node.id)}
                className={cx(
                  'cursor-pointer rounded-xl border p-3 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] relative overflow-hidden group',
                  meta.color,
                  isSelected
                    ? 'ring-2 ring-neutral-400 dark:ring-white/40 shadow-lg'
                    : 'hover:border-neutral-300 dark:hover:border-white/20 hover:bg-neutral-900/5 dark:hover:bg-white/5',
                )}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className={cx(
                      'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-10 font-bold uppercase tracking-wider',
                      meta.badge,
                    )}
                  >
                    {meta.icon}
                    {t(NODE_LABEL_KEYS[node.type])}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {node.verified && (
                      <span className="text-10 text-status-success-text font-semibold flex items-center gap-0.5">
                        <CheckCircle2 className="h-3 w-3" /> {t('s57.toulminhud.28')}
                      </span>
                    )}
                    <span className="text-10 text-faint font-mono">
                      {formatAppPercent(node.confidence)}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-neutral-900 dark:text-slate-100 font-medium leading-relaxed line-clamp-2">
                  {node.text}
                </p>

                {isSelected && (
                  <div className="mt-3 border-t border-neutral-200 dark:border-white/10 pt-2 flex items-center justify-between gap-2 animate-fade-in text-11">
                    <span className="text-faint italic">{t(NODE_HINT_KEYS[node.type])}</span>
                    {onChallengeNode && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onChallengeNode(node.id)
                        }}
                        className="flex min-h-11 items-center gap-1 rounded-md bg-neutral-900/10 dark:bg-white/10 px-2 py-1 font-semibold text-neutral-900 dark:text-white hover:bg-neutral-900/15 dark:hover:bg-white/20 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] h-6 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                      >
                        <Flame className="h-3 w-3 text-status-warning-text" />{' '}
                        {t('s57.toulminhud.29')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Structural Vulnerabilities Dropdown */}
      {evaluation.structuralVulnerabilities.length > 0 && (
        <div className="border-t border-neutral-200 dark:border-white/10 bg-neutral-50/60 dark:bg-slate-950/60 p-4">
          <button
            type="button"
            onClick={() => setShowVulnerabilities((p) => !p)}
            className="flex w-full items-center justify-between text-xs font-semibold text-status-warning-text"
          >
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>
                {t('s57.toulminhud.30', { count: evaluation.structuralVulnerabilities.length })}
              </span>
            </div>
            {showVulnerabilities ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {showVulnerabilities && (
            <div className="mt-3 space-y-2 text-xs">
              {evaluation.structuralVulnerabilities.map((v, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-secondary space-y-1"
                >
                  <p className="font-semibold text-amber-200">{v.issue}</p>
                  <p className="text-11 text-faint">{v.recommendation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </MotionSurface>
  )
}
