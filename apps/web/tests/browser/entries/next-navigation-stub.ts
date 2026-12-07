/** `next/navigation` for the render harness: the static bundle has no Next router (#2584). */
export const useSearchParams = () => new URLSearchParams('')
export const useRouter = () => ({
  push: () => {},
  replace: () => {},
  back: () => {},
  prefetch: () => {},
})
export const usePathname = () => '/templates'
export const useParams = () => ({})
