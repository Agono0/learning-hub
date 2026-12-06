'use client'

/**
 * "Everything at once": the box grid that already exists, with its templates and saved dashboards.
 *
 * This is the only system that owns box documents, so it is the only one that offers the starter
 * templates and the saved-dashboard switcher. Its component is supplied by the page (the grid
 * subtree needs the layout hook and the customizer); the descriptor lives here so the switcher can
 * list it like any other way of seeing Today.
 */
import type { DashboardSystem } from './types'

export const GRID: DashboardSystem = {
  id: 'grid',
  kind: 'grid',
  label: 'Everything at once',
  blurb:
    'Every widget on one page, in boxes you arrange. Templates and saved dashboards live here.',
  items: [],
  pinned: [],
  edit: {
    controlLabel: 'Edit layout',
    rule: 'This is the only way that uses boxes. Your saved dashboards and the templates are here.',
    canReorder: true,
    canHide: true,
    usesGrid: true,
  },
}
