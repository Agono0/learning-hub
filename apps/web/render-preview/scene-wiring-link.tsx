import React from 'react'
import { pushPath } from './scene-wiring-navigation'

/**
 * `next/link` stand-in for the scene wiring drive: the href becomes a hash the host mounts, so a
 * link press moves between the two routes the way the app's own link does.
 */
export default function Link(props: any) {
  const { href, children, onClick, ...rest } = props
  const target = typeof href === 'string' ? href : '#'
  return (
    <a
      href={`#${target}`}
      onClick={(event: React.MouseEvent) => {
        onClick?.(event)
        if (event.defaultPrevented) return
        event.preventDefault()
        pushPath(target)
      }}
      {...rest}
    >
      {children}
    </a>
  )
}
