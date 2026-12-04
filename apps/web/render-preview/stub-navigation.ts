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

export function useParams<T = Record<string, string>>(): T {
  return {} as T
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
