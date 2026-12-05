/**
 * Stand-ins for the Next runtime surfaces a page touches, so a page module can be mounted
 * outside Next. Only what a render needs: navigation reads return empty, and server-only
 * helpers return nothing. Nothing here exercises a real router or a real request.
 */
import React from 'react'

const noop = () => {}

export const useRouter = () => ({
  push: noop,
  replace: noop,
  back: noop,
  forward: noop,
  refresh: noop,
  prefetch: noop,
})

export const useSearchParams = () => new URLSearchParams()
export const usePathname = () => '/'
// A route with a dynamic segment gets its params from the sweep (`window.__SWEEP_PARAMS__`).
export const useParams = () =>
  (typeof window !== 'undefined' &&
    (window as unknown as { __SWEEP_PARAMS__?: Record<string, string> }).__SWEEP_PARAMS__) ||
  {}
export const useSelectedLayoutSegment = () => null
export const useSelectedLayoutSegments = () => []
export const redirect = noop
export const notFound = (): never => {
  throw new Error('notFound()')
}
export const permanentRedirect = noop

export const cookies = () => ({
  get: () => undefined,
  getAll: () => [],
  has: () => false,
  set: noop,
  delete: noop,
})
export const headers = () => new Headers()
export const draftMode = () => ({ isEnabled: false, enable: noop, disable: noop })

const font = () => ({
  className: 'font-stub',
  variable: '--font-stub',
  style: { fontFamily: 'inherit' },
})
export const Inter = font
export const Geist = font
export const Geist_Mono = font
export const Noto_Sans_Arabic = font
export const IBM_Plex_Sans_Arabic = font
export const Rubik = font
export const Cairo = font
export const JetBrains_Mono = font
export const Space_Grotesk = font
export const Manrope = font
export const Playfair_Display = font

export const Image = (props: any) => {
  const { src, alt, width, height, fill, priority, ...rest } = props
  return (
    <img
      src={typeof src === 'string' ? src : ''}
      alt={alt ?? ''}
      width={width}
      height={height}
      {...rest}
    />
  )
}
export default Image

export const Script = () => null
export const Link = (props: any) => {
  const { href, children, ...rest } = props
  return (
    <a href={typeof href === 'string' ? href : '#'} {...rest}>
      {children}
    </a>
  )
}
