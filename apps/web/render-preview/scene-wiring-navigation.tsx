/**
 * `next/navigation` stand-in for the scene wiring drive: the two screens are two routes, and the
 * drive has to move between them the way the app does (the exit control and the immersive link
 * both push), without a Next server. A push writes the hash, and the host in
 * `scene-wiring-entry.tsx` mounts the other route.
 */
export function pushPath(href: string): void {
  const next = href.startsWith('/') ? href : `/${href}`
  if (window.location.hash === `#${next}`) return
  window.location.hash = `#${next}`
}

export function currentPath(): string {
  const raw = window.location.hash.replace(/^#/, '')
  if (raw === '') return '/focus'
  return raw.split('?')[0] ?? '/focus'
}

export function useRouter() {
  return {
    push: (href: string) => pushPath(href),
    replace: (href: string) => pushPath(href),
    back: () => window.history.back(),
    forward: () => window.history.forward(),
    refresh: () => {},
    prefetch: () => {},
  }
}

export function usePathname(): string {
  return currentPath()
}

export function useSearchParams(): URLSearchParams {
  const raw = window.location.hash.replace(/^#/, '')
  const query = raw.includes('?') ? raw.slice(raw.indexOf('?') + 1) : ''
  return new URLSearchParams(query)
}

export function useParams(): Record<string, string> {
  return {}
}
