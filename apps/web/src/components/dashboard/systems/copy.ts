'use client'

/**
 * Catalog keys for the system registry. Each system keeps its English words in its own module (so
 * the module reads as prose), and this table points at the translated copy for the same words.
 */
import type { DashCopy } from '@/lib/dashboard-copy'
import type { DashboardSystem } from './types'

type Keys = { label: string; blurb: string; control: string; rule: string }

export const SYSTEM_COPY_KEYS: Record<string, Keys> = {
  choose: {
    label: 'dash.sys.choose.label',
    blurb: 'dash.sys.choose.blurb',
    control: 'dash.sys.choose.control',
    rule: 'dash.sys.choose.rule',
  },
  rail: {
    label: 'dash.sys.rail.label',
    blurb: 'dash.sys.rail.blurb',
    control: 'dash.sys.rail.control',
    rule: 'dash.sys.rail.rule',
  },
  deck: {
    label: 'dash.sys.deck.label',
    blurb: 'dash.sys.deck.blurb',
    control: 'dash.sys.deck.control',
    rule: 'dash.sys.deck.rule',
  },
  grid: {
    label: 'dash.sys.grid.label',
    blurb: 'dash.sys.grid.blurb',
    control: 'dash.sys.grid.control',
    rule: 'dash.sys.grid.rule',
  },
}

export function systemLabel(c: DashCopy['c'], s: DashboardSystem): string {
  const k = SYSTEM_COPY_KEYS[s.id]?.label
  return k ? c(k, s.label) : s.label
}

export function systemBlurb(c: DashCopy['c'], s: DashboardSystem): string {
  const k = SYSTEM_COPY_KEYS[s.id]?.blurb
  return k ? c(k, s.blurb) : s.blurb
}

export function systemControlLabel(c: DashCopy['c'], s: DashboardSystem): string {
  const k = SYSTEM_COPY_KEYS[s.id]?.control
  return k ? c(k, s.edit.controlLabel) : s.edit.controlLabel
}

export function systemRule(c: DashCopy['c'], s: DashboardSystem): string {
  const k = SYSTEM_COPY_KEYS[s.id]?.rule
  return k ? c(k, s.edit.rule) : s.edit.rule
}
