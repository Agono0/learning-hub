/**
 * The widget state model (spec 06.06 DSG-503).
 *
 * Every widget renders one of eight states, and the transitions are explicit so a widget cannot
 * invent its own. A transition never throws away the last good render until the replacement is
 * ready, except for denied and error, which say something the old render would contradict. A state
 * change is announced once, and only when the widget asked for announcements.
 */
export const WIDGET_STATES = [
  'loading',
  'ready',
  'empty',
  'denied',
  'offline',
  'stale',
  'error',
  'unsupported',
] as const
export type WidgetState = (typeof WIDGET_STATES)[number]

export type WidgetEvent =
  | 'load'
  | 'loaded'
  | 'loaded_empty'
  | 'denied'
  | 'failed'
  | 'went_offline'
  | 'went_stale'
  | 'unsupported'
  | 'retry'

const TRANSITIONS: Readonly<Record<WidgetState, Partial<Record<WidgetEvent, WidgetState>>>> = {
  loading: {
    loaded: 'ready',
    loaded_empty: 'empty',
    denied: 'denied',
    failed: 'error',
    went_offline: 'offline',
    unsupported: 'unsupported',
  },
  ready: {
    load: 'loading',
    went_stale: 'stale',
    went_offline: 'offline',
    denied: 'denied',
    failed: 'error',
    unsupported: 'unsupported',
  },
  empty: {
    load: 'loading',
    loaded: 'ready',
    went_offline: 'offline',
    denied: 'denied',
    failed: 'error',
    unsupported: 'unsupported',
  },
  stale: {
    load: 'loading',
    loaded: 'ready',
    went_offline: 'offline',
    denied: 'denied',
    failed: 'error',
    unsupported: 'unsupported',
  },
  offline: {
    load: 'loading',
    loaded: 'ready',
    denied: 'denied',
    unsupported: 'unsupported',
  },
  denied: {
    load: 'loading',
    loaded: 'ready',
    unsupported: 'unsupported',
  },
  error: {
    retry: 'loading',
    load: 'loading',
    unsupported: 'unsupported',
  },
  unsupported: {},
}

/** The next state; an event that does not apply leaves the widget where it is. */
export function nextWidgetState(state: WidgetState, event: WidgetEvent): WidgetState {
  return TRANSITIONS[state][event] ?? state
}

/** False only for denied and error: every other transition keeps the last good render (rule 6). */
export function keepsPreviousRender(to: WidgetState): boolean {
  return to !== 'denied' && to !== 'error'
}

/** Rule 1: the skeleton reserves the final height, so nothing jumps when the data lands. */
export function skeletonHeight(finalHeight: number): number {
  return Math.max(0, Math.round(finalHeight))
}

export const STATE_COPY_KEY: Readonly<Record<WidgetState, string>> = {
  loading: 'designer.state.loading',
  ready: 'designer.state.ready',
  empty: 'designer.state.empty',
  denied: 'designer.state.denied',
  offline: 'designer.state.offline',
  stale: 'designer.state.stale',
  error: 'designer.state.error',
  unsupported: 'designer.state.unsupported',
}

export type StateAction = 'none' | 'retry' | 'choose_source' | 'add_data' | 'refresh'

/** What the state offers the learner: one action, never a dead end (rule 2). */
export function stateAction(state: WidgetState): StateAction {
  switch (state) {
    case 'empty':
      return 'add_data'
    case 'denied':
      return 'choose_source'
    case 'error':
      return 'retry'
    case 'stale':
    case 'offline':
      return 'refresh'
    default:
      return 'none'
  }
}

/**
 * Rule 7: announce once, politely, only when the state actually changed and the widget opted in.
 * Returns the copy key to announce, or null.
 */
export function announceState(
  previous: WidgetState,
  next: WidgetState,
  announcementsEnabled: boolean,
): string | null {
  if (!announcementsEnabled || previous === next) return null
  return STATE_COPY_KEY[next]
}
