/** next/navigation stand-in that records intent, so the sweep can see a navigation the page asked for. */
export function useSearchParams(): URLSearchParams {
  return new URLSearchParams(window.location.search)
}
export function usePathname(): string {
  return new URLSearchParams(window.location.search).get('pathname') ?? window.location.pathname
}
export function useParams<T = Record<string, string>>(): T {
  return {} as T
}
export function useRouter() {
  const rec = (how: string) => (href: string) => {
    const w = window as any
    ;(w.__nav ??= []).push(`${how}:${href}`)
  }
  return {
    push: rec('push'),
    replace: rec('replace'),
    back: rec('back'),
    forward: rec('forward'),
    refresh: rec('refresh'),
    prefetch: () => {},
  }
}
