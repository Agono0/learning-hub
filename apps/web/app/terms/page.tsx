import type { Metadata } from 'next'
import { TermsGlossary } from '@/components/TermsGlossary'

export const metadata: Metadata = { title: 'Glossary' }

/** The glossary surface (spec 18.57, TXM-001 to TXM-008). */
export default function TermsPage() {
  return <TermsGlossary />
}
