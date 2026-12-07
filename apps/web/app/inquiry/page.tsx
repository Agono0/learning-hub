import { pageMetadata } from '@/lib/page-metadata'
/**
 * @file apps/web/app/inquiry/page.tsx
 * @description Next.js page route entrypoint for Dual-Space Scientific Discovery Studio.
 */

import React from 'react'
import { InquiryStudio } from '@/components/InquiryStudio'
import { MotionSurface } from '@/motion'

export const metadata = pageMetadata(
  'Dual-Space Scientific Discovery Studio implementing Klahr & Dunbar (1988) SDDS, Chen & Klahr (1999) VOTAT, and Chinn & Brewer (1993) anomalous evidence crucible.',
)

export default function InquiryPage() {
  return (
    <MotionSurface id="inquiry.page" as="div" className="container mx-auto">
      <InquiryStudio />
    </MotionSurface>
  )
}
