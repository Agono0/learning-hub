'use client'

/**
 * A dashboard *system*: one way of composing Today, declared as data plus one component.
 *
 * Why this exists: the page had two customization models at once (a widget document the
 * customizer arranges, and a hero block rendered outside it), so "customize" meant "customize
 * most of it". A system owns its own arrangement, states its own ordering rule, and states in
 * words what its edit control is allowed to do. Adding a fourth way to see Today is adding a
 * module here and one line in registry.ts; no page file changes.
 *
 * Every system reads the same `DashboardData` and the same widget registry. A system that needs a
 * number the payload does not carry derives it; it never fetches its own.
 */
import type React from 'react'
import type { DashboardData } from '@/server/handlers/dashboard/route'

/** Ids the systems can compose. `action-*` blocks are derived from the payload; the rest are widgets. */
export type BlockId = string

/** One system's saved arrangement: the order of its blocks, and the ones it hides. */
export interface Arrangement {
  order: BlockId[]
  hidden: BlockId[]
}

/** What an edit control may do in a system, and how it says so. */
export interface SystemEditModel {
  /** The edit control's own words ("Edit the sections below"). */
  controlLabel: string
  /** One line, shown while editing, that states this system's rule. */
  rule: string
  canReorder: boolean
  canHide: boolean
  /** True only for the box-grid system, which is the one that owns documents and templates. */
  usesGrid: boolean
}

export interface SystemRenderProps {
  data: DashboardData
  /** The arranged block order for this system, pinned blocks already first. */
  order: BlockId[]
  /** Blocks this system hides. */
  hidden: BlockId[]
  edit: boolean
  /** Move a block one slot. */
  move: (id: BlockId, dir: -1 | 1) => void
  /** Show or hide a block. */
  toggleHidden: (id: BlockId) => void
  /** Ids that never move and never hide. */
  pinned: readonly BlockId[]
  /** Enter this system's edit mode. */
  onEdit: () => void
  /** Leave edit mode. */
  done: () => void
}

export interface DashboardSystem {
  id: string
  /** `blocks` systems render their own composition; `grid` is the box grid the page supplies. */
  kind: 'blocks' | 'grid'
  /** Words a person would use, not our internal direction numbers. */
  label: string
  /** One line: what this way of seeing today is for. */
  blurb: string
  /** Blocks this system can show, in its default order. */
  items: readonly BlockId[]
  /** Blocks that always stay first, in this order. */
  pinned: readonly BlockId[]
  edit: SystemEditModel
  /** Present on every `blocks` system; the grid's subtree comes from the page. */
  Component?: React.ComponentType<SystemRenderProps>
}
