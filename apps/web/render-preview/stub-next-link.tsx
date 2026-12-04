/** `next/link` for the harness: an anchor with the same props, since there is no router here. */
import React from 'react'

export default function Link({
  href,
  children,
  ...rest
}: { href: string; children?: React.ReactNode } & Record<string, unknown>) {
  return (
    <a href={typeof href === 'string' ? href : '#'} {...rest}>
      {children}
    </a>
  )
}
