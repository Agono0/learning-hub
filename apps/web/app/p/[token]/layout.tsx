import type { Metadata } from 'next'
import type { ReactNode } from 'react'

/**
 * A published page is noindex until its publisher turns indexing on (PGS-293 rule 1), and it sends
 * no referrer to any link it holds. The publisher's own choice is applied at read time: the public
 * route sends `X-Robots-Tag` and the reader sets the meta tag from the response, so a crawler that
 * runs no script still sees `noindex`.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

export default function PublicPageLayout({ children }: { children: ReactNode }) {
  return children
}
