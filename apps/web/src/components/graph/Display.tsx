'use client'

/**
 * Display options (spec 05.22 KNW-365): how the graph is drawn, never
 * what it shows. Label visibility (always / on zoom / on hover, default
 * on zoom), node size by link count (4-24 px) or fixed, arrows and line
 * thickness (1-4 px), the four force sliders with one reset, freeze and
 * unfreeze, and the text-only list alternative (rule 6). Reduced motion
 * starts frozen (rule 7).
 */
import React from 'react'
import type { Translate } from './FilterPanel'
import './graph-lane-catalogs'

export interface DisplayOptions {
  labels: 'always' | 'zoom' | 'hover'
  nodeSize: 'links' | 'fixed'
  arrows: boolean
  thickness: number // 1..4 px
  forces: { center: number; repel: number; link: number; distance: number }
  frozen: boolean
}

export const DEFAULT_DISPLAY: DisplayOptions = {
  labels: 'zoom',
  nodeSize: 'links',
  arrows: true,
  thickness: 2,
  forces: { center: 0.02, repel: 0.0004, link: 0.05, distance: 0.2 },
  frozen: false,
}

export const NODE_SIZE_MIN = 4
export const NODE_SIZE_MAX = 24

/** Node radius in px for the size-by-links mode (KNW-365 rule 2). */
export function nodeSizePx(degree: number, maxDegree: number, opts: DisplayOptions): number {
  if (opts.nodeSize === 'fixed' || maxDegree <= 0) return (NODE_SIZE_MIN + NODE_SIZE_MAX) / 2 / 2
  const t = Math.min(1, degree / maxDegree)
  return (NODE_SIZE_MIN + t * (NODE_SIZE_MAX - NODE_SIZE_MIN)) / 2
}

/** Reduced motion readers start frozen and without layout animation (rule 7). */
export function displayForReducedMotion(base: DisplayOptions): DisplayOptions {
  if (typeof window === 'undefined') return base
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? { ...base, frozen: true }
    : base
}

const FORCE_KEYS = ['center', 'repel', 'link', 'distance'] as const

export interface DisplayProps {
  t: Translate
  options: DisplayOptions
  onChange: (next: DisplayOptions) => void
  listView: boolean
  onToggleListView: (on: boolean) => void
}

export function Display({ t, options, onChange, listView, onToggleListView }: DisplayProps) {
  const set = (patch: Partial<DisplayOptions>) => onChange({ ...options, ...patch })
  return (
    <section aria-label={t('graph.display.title')} className="text-sm" data-testid="graph-display">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{t('graph.display.title')}</span>
        <label className="inline-flex items-center gap-1">
          {t('graph.display.labels')}
          <select
            value={options.labels}
            onChange={(e) => set({ labels: e.target.value as DisplayOptions['labels'] })}
            className="rounded border border-neutral-300 px-1 py-0.5 dark:border-neutral-700"
          >
            <option value="always">{t('graph.display.labels.always')}</option>
            <option value="zoom">{t('graph.display.labels.zoom')}</option>
            <option value="hover">{t('graph.display.labels.hover')}</option>
          </select>
        </label>
        <label className="inline-flex items-center gap-1">
          {t('graph.display.node-size')}
          <select
            value={options.nodeSize}
            onChange={(e) => set({ nodeSize: e.target.value as DisplayOptions['nodeSize'] })}
            className="rounded border border-neutral-300 px-1 py-0.5 dark:border-neutral-700"
          >
            <option value="links">{t('graph.display.node-size.links')}</option>
            <option value="fixed">{t('graph.display.node-size.fixed')}</option>
          </select>
        </label>
        <label className="inline-flex items-center gap-1 py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            checked={options.arrows}
            onChange={(e) => set({ arrows: e.target.checked })}
          />
          {t('graph.display.arrows')}
        </label>
        <label className="inline-flex items-center gap-1">
          {t('graph.display.thickness')}
          <input
            type="range"
            min={1}
            max={4}
            step={1}
            value={options.thickness}
            onChange={(e) => set({ thickness: Number(e.target.value) })}
            aria-label={t('graph.display.thickness')}
          />
        </label>
        <button
          type="button"
          onClick={() => set({ frozen: !options.frozen })}
          aria-pressed={options.frozen}
          className="rounded border border-neutral-300 px-2 py-0.5 dark:border-neutral-700"
        >
          {options.frozen ? t('graph.display.unfreeze') : t('graph.display.freeze')}
        </button>
        <button
          type="button"
          onClick={() => onToggleListView(!listView)}
          aria-pressed={listView}
          className="rounded border border-neutral-300 px-2 py-0.5 dark:border-neutral-700"
        >
          {listView ? t('graph.display.canvas') : t('graph.display.list')}
        </button>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        {FORCE_KEYS.map((k) => (
          <label key={k} className="inline-flex items-center gap-1 text-xs">
            {t(`graph.display.force.${k}`)}
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={options.forces[k]}
              onChange={(e) => set({ forces: { ...options.forces, [k]: Number(e.target.value) } })}
              aria-label={t(`graph.display.force.${k}`)}
            />
          </label>
        ))}
        <button
          type="button"
          onClick={() => set({ forces: { ...DEFAULT_DISPLAY.forces } })}
          className="text-xs underline"
        >
          {t('graph.display.reset-forces')}
        </button>
      </div>
    </section>
  )
}
