import type { Metadata } from 'next'
import type { ReactNode } from 'react'

/**
 * One prerendered address, so the native static export can build this segment at all.
 *
 * A published page's address is the publisher's own (`/p/<slug>`, what they typed or took from the
 * page title), so the segment cannot become a query parameter the way the runtime-id screens did:
 * a static sibling under /p would shadow a page slugged "detail", which is why
 * tests/pages-static-routes.test.ts forbids one. This is the smallest thing that keeps the export
 * building. It does not make an arbitrary published address resolve inside the native app - no
 * static export can, since the value exists only at runtime. Publishing is read by visitors on the
 * web target, where `dynamicParams` stays on and every real slug still renders at request time.
 */
export function generateStaticParams() {
  return [{ token: 'static-export-placeholder' }]
}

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
