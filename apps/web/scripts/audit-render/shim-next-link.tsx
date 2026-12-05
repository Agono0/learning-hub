import React from 'react'
// next/link and next/image stand in as plain elements: the audit only needs layout.
// Router-only props (prefetch, replace, scroll, passHref, legacyBehavior) are dropped so the
// DOM never receives them; forwarding them logs "non-boolean attribute" errors on every shot.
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
export function Image(props: any) {
  return <img {...props} alt={props.alt ?? ''} />
}
