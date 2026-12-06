import React from 'react'
// next/link and next/image stand in as plain elements: the audit only needs layout.
export default function Link({ href, children, ...rest }: any) {
  return (
    <a href={typeof href === 'string' ? href : '#'} {...rest}>
      {children}
    </a>
  )
}
export function Image(props: any) {
  return <img {...props} alt={props.alt ?? ''} />
}
