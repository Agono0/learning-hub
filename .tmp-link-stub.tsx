import type { ReactNode } from 'react'
export default function Link(props: { href: string; className?: string; children?: ReactNode }) {
  return <a href={props.href} className={props.className}>{props.children}</a>
}
