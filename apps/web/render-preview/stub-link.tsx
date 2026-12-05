import React from 'react'

/**
 * Stand-in for next/link so the reader can be mounted outside the Next runtime.
 *
 * `next/link` consumes the props that mean something only to the Next router. Forwarding them to
 * the anchor hands them to the DOM, which rejects them - "Received `false` for a non-boolean
 * attribute `prefetch`" - and puts a red console error on every harness shot of a page that
 * passes one. They are dropped here instead, so a shot's console carries only real errors.
 */
const ROUTER_ONLY_PROPS = ['prefetch', 'replace', 'scroll', 'passHref', 'legacyBehavior'] as const

export default function Link(props: any) {
  const { href, children, ...rest } = props
  const anchorProps: Record<string, unknown> = {}
  for (const key of Object.keys(rest)) {
    if (!(ROUTER_ONLY_PROPS as readonly string[]).includes(key)) anchorProps[key] = rest[key]
  }
  return (
    <a href={typeof href === 'string' ? href : '#'} {...anchorProps}>
      {children}
    </a>
  )
}
