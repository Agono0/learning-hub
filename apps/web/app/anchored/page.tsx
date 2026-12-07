import { pageMetadata } from '@/lib/page-metadata'
/**
 * @file apps/web/app/anchored/page.tsx
 * @description Anchored Instruction & Situated Macrocontext Studio Page.
 */

import React from 'react'
import { AnchoredInstructionStudio } from '@/components/AnchoredInstructionStudio'
import { MotionSurface } from '@/motion'

export const metadata = pageMetadata(
  'Vanderbilt CTGV generative macrocontexts overcoming the inert knowledge problem through authentic problem solving, sub-goal hierarchies, and sensitivity simulation.',
)

export default function AnchoredInstructionPage() {
  return (
    <MotionSurface id="anchored.page" as="div" className="container mx-auto space-y-5">
      <AnchoredInstructionStudio />
    </MotionSurface>
  )
}
