/**
 * Stand-in for `next/navigation` in the browser harness: the pieces a client component reads, backed
 * by the page's own URL. Enough for a component that reads `useSearchParams`; a component that
 * navigates gets a no-op router, which is honest for a still photograph.
 *
 * Every one of these returns a stable identity for a given URL. A harness that hands a new object to
 * every render makes any dependency list around it re-run, so a page can pass for the wrong reason
 * and a real render loop can look like a harness loop. AppShell is the case that found it: its
 * `NotesCommandHost` registers commands in an effect that depends on the router, so a fresh router
 * per render bumped the command bus forever and the shell died with "Maximum update depth exceeded"
 * before its first paint.
 */
let cachedSearch = ''
let cachedParams = new URLSearchParams()

export function useSearchParams(): URLSearchParams {
  const search = window.location.search
  if (search !== cachedSearch) {
    cachedSearch = search
    cachedParams = new URLSearchParams(search)
  }
  return cachedParams
}

export function usePathname(): string {
  // A harness page may stand in for a route: `?pathname=/settings/billing`.
  return new URLSearchParams(window.location.search).get('pathname') ?? window.location.pathname
}

const EMPTY_PARAMS = {} as Record<string, string>
let cachedParamsRaw: string | null = null
let cachedSegment: Record<string, string> = EMPTY_PARAMS

/**
 * The segment params a harness page stands in for: `?params={"publicId":"solar-notes"}`.
 *
 * Without this the shim answered `{}` for every dynamic route, so a component that reads
 * `useParams()` rendered its miss or empty state and the frame was of the wrong screen. A route
 * entry supplies the segment the way a real request would; anything unreadable is `{}`, which keeps
 * a non-dynamic page behaving exactly as before.
 */
export function useParams<T = Record<string, string>>(): T {
  const raw = new URLSearchParams(window.location.search).get('params')
  if (!raw) return EMPTY_PARAMS as T
  if (raw !== cachedParamsRaw) {
    cachedParamsRaw = raw
    try {
      const parsed = JSON.parse(raw)
      cachedSegment =
        parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : EMPTY_PARAMS
    } catch {
      cachedSegment = EMPTY_PARAMS
    }
  }
  return cachedSegment as T
}

const NOOP_ROUTER = {
  push: () => {},
  replace: () => {},
  back: () => {},
  forward: () => {},
  refresh: () => {},
  prefetch: () => {},
}

export function useRouter() {
  return NOOP_ROUTER
}

/**
 * `notFound()` in a browser bundle: Next's own throw, with the digest its error boundary keys on.
 *
 * The dev-fixture routes (`app/dev/accessibility-controls`, `app/dev/accessibility-overlays`) call
 * it in the branch where `process.env.NODE_ENV` is not `development`, and every bundle here defines
 * that as `"development"`, so nothing reaches it - the import only had to resolve. It throws rather
 * than returning so that a frame which does reach it fails where the screen cannot exist, instead
 * of photographing a page that a real request would have answered with a 404 (#6099).
 */
export function notFound(): never {
  const error = new Error('NEXT_NOT_FOUND') as Error & { digest?: string }
  error.digest = 'NEXT_NOT_FOUND'
  throw error
}
