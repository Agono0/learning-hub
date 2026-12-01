/**
 * A deleted workspace's public face (spec 15.110, DPF-001 and DPF-002).
 *
 * The moment an owner confirms the first delete step, every public surface stops serving with the same
 * not-found answer an unpublished page gives. A cancel during the grace period restores exactly what went
 * down. Nothing public ever says the workspace is being deleted, because that confirms it existed.
 */

/** The public surfaces a workspace can have (DPF-001 rule 1). */
export const PUBLIC_SURFACES = ['site', 'form', 'join-link', 'export-link'] as const

export type PublicSurface = (typeof PUBLIC_SURFACES)[number]

export type SurfaceState = 'serving' | 'not-found'

/** What each surface serves when it stops (DPF-001 rules 2 and 6). */
export interface SurfaceRecord {
  surface: PublicSurface
  /** Whether the surface was public before the deletion started, so a cancel can put it back. */
  wasPublic: boolean
  state: SurfaceState
}

export interface DeletionStart {
  records: readonly SurfaceRecord[]
  /** True when a submission already in flight is refused with the same not-found (rule 3). */
  inFlightRefused: true
  /** One line on the confirm screen, naming the consequence for strangers (rule 1). */
  confirmLine: string
}

/** Step one stops every surface at once and records what each one was, for a cancel to restore. */
export function beginDeletion(records: readonly SurfaceRecord[]): DeletionStart {
  return {
    records: records.map((r) => ({ ...r, state: 'not-found' as SurfaceState })),
    inFlightRefused: true,
    confirmLine:
      'Your public sites, forms and join links stop working immediately, for visitors as well as members.',
  }
}

/** A cancel during grace restores each surface to its recorded prior visibility (rule 4). */
export function cancelDeletion(start: DeletionStart): SurfaceRecord[] {
  return start.records.map((r) => ({
    ...r,
    state: r.wasPublic ? ('serving' as SurfaceState) : ('not-found' as SurfaceState),
  }))
}

/** After the grace period every surface, and every unexpired export link, serves not-found forever (rule 5). */
export function completeDeletion(records: readonly SurfaceRecord[]): SurfaceRecord[] {
  return records.map((r) => ({ ...r, state: 'not-found' as SurfaceState }))
}

/**
 * The only answer a public surface may give. There is no "being deleted" page: the equivalence exists so a
 * visitor cannot learn that the workspace was ever there (rule 2).
 */
export function publicResponse(): { status: 404; body: string } {
  return { status: 404, body: 'Not found.' }
}

/** A member sees the state and the grace dates inside the app, stated once, with no blame (DPF-002 rule 2). */
export function memberNotice(input: { graceEndsAtMs: number; restoreUntilMs: number }): {
  body: string
  oncePerState: true
} {
  const day = (ms: number) => new Date(ms).toISOString().slice(0, 10)
  return {
    body: `This workspace is being deleted. Its data can be restored until ${day(input.restoreUntilMs)}; deletion completes on ${day(input.graceEndsAtMs)}. You can export your own data until then.`,
    oncePerState: true,
  }
}

/** Respondents and visitors are never contacted: no mail, no banner, no page (DPF-002 rule 1). */
export function respondentContactAllowed(): false {
  return false
}
