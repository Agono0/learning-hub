import React from 'react'
export default function Link({
  href,
  children,
  ...r
}: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a href={href} {...r}>
      {children}
    </a>
  )
}
