import type { Metadata } from 'next'
import type { ReactNode } from 'react'

/** Published forms are never indexed and send no referrer (FRS-001 rule 10). */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

export default function PublicFormLayout({ children }: { children: ReactNode }) {
  return children
}
