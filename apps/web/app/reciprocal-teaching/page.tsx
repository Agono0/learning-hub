/**
 * @file apps/web/app/reciprocal-teaching/page.tsx
 * @description Next.js page route entrypoint for Reciprocal Teaching & Dialogic Questioning Studio.
 */

import React from 'react'
import { ReciprocalTeachingStudio } from '@/components/ReciprocalTeachingStudio'
import { MotionSurface } from '@/motion'

export const metadata = {
  title: 'Reciprocal Teaching Studio | Learning HUB',
  description:
    'Reciprocal Teaching & Dialogic Questioning Studio implementing Palincsar & Brown (1984), Chi ICAP Framework (2014), and King (1999) guided thought-provoking question stems.',
}

export default function ReciprocalTeachingPage() {
  return (
    <MotionSurface id="reciprocal-teaching.page" as="div" className="container mx-auto space-y-5">
      <ReciprocalTeachingStudio />
    </MotionSurface>
  )
}
