/**
 * Layout switcher model (DSG-007.1, DSG-007.3, DSG-008.1): the lists and labels the header menu shows, kept pure so
 * the ordering, the fallback after a delete and the duplicate naming are testable without a DOM.
 */
import { LAYOUT_TEMPLATES, nextLayoutId } from '@learning-hub/core/layout-engine'
import '../ui/lane-catalogs/subsets/src-lib--l3-page-designer-layout'

export interface LayoutSummaryRow {
  id: string
  name: string
  surface: string
  position: number
  items: number
  updatedAt: string
}

type T = (key: string, params?: Record<string, string | number>) => string

export interface Choice {
  id: string
  label: string
}

/** Starter layouts, in spec order, labelled in the active locale. */
export function templateChoices(t: T): Choice[] {
  return LAYOUT_TEMPLATES.map((template) => ({
    id: template.id,
    label: t(`designer.layout.template.${template.id}`),
  }))
}

/** Saved dashboards, in switcher order. A layout saved without a name still gets a label. */
export function layoutChoices(layouts: readonly LayoutSummaryRow[], t: T): Choice[] {
  return [...layouts]
    .sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
    .map((layout) => ({
      id: layout.id,
      label: layout.name.trim() || t('designer.layout.untitled'),
    }))
}

/**
 * Which dashboard is active after deleting one. The shipped dashboard (null) is always a valid landing spot, so a
 * delete can never leave the page without a layout.
 */
export function activeAfterDelete(
  layouts: readonly LayoutSummaryRow[],
  deletedId: string,
  activeId: string | null,
): string | null {
  if (activeId !== deletedId) return activeId
  const rest = layouts.filter((l) => l.id !== deletedId)
  if (rest.length === 0) return null
  const sorted = [...rest].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id))
  return sorted[0]!.id
}

/**
 * The name a new dashboard takes: the label itself when nothing holds it, otherwise the duplicate
 * name. A first template used to land as "Exam prep copy", which reads like a copy of something the
 * learner never made.
 */
export function freeName(label: string, existing: readonly string[]): string {
  const base = label.trim() || 'Dashboard'
  const taken = new Set(existing.map((n) => n.trim().toLowerCase()))
  return taken.has(base.toLowerCase()) ? duplicateName(base, existing) : base
}

/** "Focus 2" for a duplicate, so two dashboards never share a name. */
export function duplicateName(name: string, existing: readonly string[]): string {
  const base = `${name.trim() || 'Dashboard'} copy`.slice(0, 72)
  const taken = new Set(existing.map((n) => n.trim().toLowerCase()))
  if (!taken.has(base.toLowerCase())) return base
  for (let n = 2; n < 100; n += 1) {
    const candidate = `${base} ${n}`
    if (!taken.has(candidate.toLowerCase())) return candidate
  }
  return base
}

export function newLayoutId(base: string, layouts: readonly LayoutSummaryRow[]): string {
  return nextLayoutId(
    base,
    layouts.map((l) => l.id),
  )
}
