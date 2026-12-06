/**
 * Stand-in for `next/navigation` in the browser harness: the pieces a client component reads, backed
 * by the page's own URL. Enough for a component that reads `useSearchParams`; a component that
 * navigates gets a no-op router, which is honest for a still photograph.
 */
export function useSearchParams(): URLSearchParams {
  return new URLSearchParams(window.location.search)
}

export function usePathname(): string {
  // A harness page may stand in for a route: `?pathname=/settings/billing`.
  return new URLSearchParams(window.location.search).get('pathname') ?? window.location.pathname
}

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
  if (!raw) return {} as T
  try {
    const parsed = JSON.parse(raw)
    return (parsed && typeof parsed === 'object' ? parsed : {}) as T
  } catch {
    return {} as T
  }
}

export function useRouter() {
  return {
    push: () => {},
    replace: () => {},
    back: () => {},
    forward: () => {},
    refresh: () => {},
    prefetch: () => {},
  }
}
