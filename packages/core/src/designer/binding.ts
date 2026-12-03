/**
 * Binding a data widget to a source (spec 06.06 DSG-501).
 *
 * A binding stores ids and a kind, never a copied schema, so a renamed property or a renamed
 * database flows through on the next load. Every widget declares which kinds it accepts, a widget
 * with no binding renders "choose a source" instead of sample numbers, and a source the learner
 * cannot read renders denied rather than empty, because those two mean different things.
 */
export const BINDING_KINDS = ['database', 'view', 'query', 'metric'] as const
export type BindingKind = (typeof BINDING_KINDS)[number]

/** Stored inside `Placement.config.binding` (DSG-501 data). */
export interface WidgetBinding {
  kind: BindingKind
  id: string
  /** A view binds to a database too, so the picker can show where it lives. */
  viewId?: string
  /** Only for a `query` binding: the query text or its saved id. */
  query?: string
}

/** A source the picker can offer, as the caller's read checks reported it. */
export interface BindableSource {
  id: string
  kind: BindingKind
  name: string
  /** False when the learner has no read access; the picker still needs it to render denied. */
  readable: boolean
  shared?: boolean
  /** Property names, used to decide which filters survive a rebind (rule 4). */
  properties?: readonly string[]
  /** Epoch ms of last use, so the picker can list recent sources first. */
  lastUsedAt?: number
}

/** The part of a widget registration a binding cares about. */
export interface BindingWidget {
  id: string
  accepts: readonly BindingKind[]
}

export type BindingProblemCode =
  'unknown_kind' | 'kind_not_accepted' | 'missing_id' | 'missing_view' | 'missing_query'

export interface BindingProblem {
  code: BindingProblemCode
  /** The field path a form can point at. */
  path: string
  /** One sentence, safe to show next to the field. */
  message: string
}

export type BindingCheck = { ok: true } | { ok: false; problem: BindingProblem }

/** Validate a binding before a save; an unknown kind fails with its field path (rule 7). */
export function validateBinding(
  widget: BindingWidget,
  binding: WidgetBinding | null | undefined,
): BindingCheck {
  if (!binding) {
    return {
      ok: false,
      problem: {
        code: 'missing_id',
        path: 'config.binding',
        message: 'Choose a source for this widget.',
      },
    }
  }
  if (!BINDING_KINDS.includes(binding.kind)) {
    return {
      ok: false,
      problem: {
        code: 'unknown_kind',
        path: 'config.binding.kind',
        message: 'That is not a kind of source this app knows.',
      },
    }
  }
  if (!widget.accepts.includes(binding.kind)) {
    return {
      ok: false,
      problem: {
        code: 'kind_not_accepted',
        path: 'config.binding.kind',
        message: `This widget cannot bind to a ${binding.kind}.`,
      },
    }
  }
  if (!binding.id || !binding.id.trim()) {
    return {
      ok: false,
      problem: {
        code: 'missing_id',
        path: 'config.binding.id',
        message: 'Choose a source for this widget.',
      },
    }
  }
  if (binding.kind === 'view' && !binding.viewId) {
    return {
      ok: false,
      problem: {
        code: 'missing_view',
        path: 'config.binding.viewId',
        message: 'A view binding needs the view it points at.',
      },
    }
  }
  if (binding.kind === 'query' && !binding.query?.trim()) {
    return {
      ok: false,
      problem: {
        code: 'missing_query',
        path: 'config.binding.query',
        message: 'A query binding needs its query.',
      },
    }
  }
  return { ok: true }
}

export type BindingState = 'unbound' | 'ready' | 'denied'

/** What the widget renders: no binding is unbound, an unreadable source is denied (rules 3 and 5). */
export function bindingState(
  binding: WidgetBinding | null | undefined,
  sources: readonly BindableSource[],
): BindingState {
  if (!binding) return 'unbound'
  const source = sources.find((candidate) => candidate.id === binding.id)
  if (!source) return 'unbound'
  return source.readable ? 'ready' : 'denied'
}

/** The picker lists only readable sources, recent first, then by name (rule 6). */
export function pickableSources(sources: readonly BindableSource[]): BindableSource[] {
  return sources
    .filter((source) => source.readable)
    .sort((a, b) => (b.lastUsedAt ?? 0) - (a.lastUsedAt ?? 0) || a.name.localeCompare(b.name))
}

export interface RebindResult {
  binding: WidgetBinding
  /** Filters the new source kept, in their original order. */
  keptFilters: string[]
  /** Filters dropped because the new source has no such property. */
  droppedFilters: string[]
  /** Set when anything was dropped, so the panel can say it once. */
  note: 'filters_dropped' | null
}

/**
 * Point a widget at another source (rule 4): filters survive when the new source has the matching
 * property, and the rest are dropped with a note rather than silently ignored.
 */
export function rebind(
  filters: Readonly<Record<string, unknown>>,
  source: BindableSource,
  binding: Omit<WidgetBinding, 'id'> = { kind: source.kind },
): RebindResult {
  const properties = new Set(source.properties ?? [])
  const keptFilters: string[] = []
  const droppedFilters: string[] = []
  for (const key of Object.keys(filters)) {
    if (properties.has(key)) keptFilters.push(key)
    else droppedFilters.push(key)
  }
  // The source decides the kind unless the caller is rebinding across kinds on purpose.
  const next: WidgetBinding = { ...binding, id: source.id }
  return {
    binding: next,
    keptFilters,
    droppedFilters,
    note: droppedFilters.length ? 'filters_dropped' : null,
  }
}
