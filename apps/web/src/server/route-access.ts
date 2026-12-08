/**
 * The access declaration, read at request time (#2817).
 *
 * Twenty-odd handler modules export `access`, and until now nothing in the application read it: the
 * object was documentation that looked like a gate, the suite asserted its values, and a reader
 * could believe a capability was required when only a principal was. `withAccess` is the reader.
 *
 * It wraps the handler BODY, inside `withRoute`: `withRoute(withAccess(access, async (req) => ...))`.
 * The order matters - `withRoute` is what turns a thrown `ApiError` into a JSON 401/403, so a guard
 * outside it would surface as an unhandled rejection instead of a refusal.
 *
 * It sits here rather than in `lib/api.ts` because `lib/auth.ts` imports `ApiError` from there, so
 * the wrapper cannot live in the same module without a cycle.
 *
 * It only adds a check: the body still makes its own `requirePrincipal` call, and the wrapper
 * refuses first. An owner session holds `*` and passes; a key passes only on a scope that carries
 * the capability; a member is refused unless the body itself asks for a seat.
 */
import { requirePrincipal } from '@/lib/auth'

/**
 * The shape a handler module exports as `access` (PRM-080).
 *
 * `capability` is one capability for the whole route, or a record when a read needs less than a
 * write: `{ default: 'courses.staff', GET: 'content.read' }` (#2817). The record keeps one
 * declaration per module, so the static ratchet still sees it, and states the difference once.
 */
export interface RouteAccess {
  visibility: string
  capability?: string | ({ default: string } & Record<string, string>)
}

/** A handler body, as `withRoute` takes it. */
export type RouteBody<C> = (req: Request, context: C) => Promise<Response>

/**
 * The body, guarded by the capability its module declares.
 *
 * A declaration with no capability is returned untouched: it says who may see the route, not what
 * they may do, and inventing a capability for it would be a guess.
 */
export function withAccess<C>(
  access: RouteAccess,
  body: RouteBody<C>,
  opts: { allowMember?: boolean } = {},
): RouteBody<C> {
  const declared = access.capability
  if (!declared) return body
  return async (req: Request, context: C) => {
    const capability =
      typeof declared === 'string' ? declared : (declared[req.method] ?? declared.default)
    // `allowMember` mirrors what the body asks for. A page route admits a member and lets the page
    // seat decide; refusing the member here would be a stricter gate than the route ever had.
    requirePrincipal(req, { capability, allowMember: opts.allowMember })
    return body(req, context)
  }
}
