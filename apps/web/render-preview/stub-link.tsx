import React from 'react'

/** Stand-in for next/link so the reader can be mounted outside the Next runtime. */
export default function Link(props: any) {
  const { href, children, ...rest } = props
  return (
    <a href={typeof href === 'string' ? href : '#'} {...rest}>
      {children}
    </a>
  )
}
