/**
 * Empty states in the reader (spec 18/49 WLC-006): an empty library and an empty notes list each get
 * one next action, a short line, no marketing text, and no required illustration.
 */
export type EmptyKind = 'library' | 'notes'

export interface EmptyState {
  kind: EmptyKind
  titleKey: string
  bodyKey: string
  /** Rule 1: exactly one action. */
  actionKey: string
  href: string
}

export function emptyStateFor(kind: EmptyKind): EmptyState {
  return kind === 'library'
    ? {
        kind,
        titleKey: 'wlc.empty.library.title',
        bodyKey: 'wlc.empty.library.body',
        actionKey: 'wlc.empty.library.action',
        href: '/reading/welcome#welcome-open',
      }
    : {
        kind,
        titleKey: 'wlc.empty.notes.title',
        bodyKey: 'wlc.empty.notes.body',
        actionKey: 'wlc.empty.notes.action',
        href: '/reading',
      }
}
