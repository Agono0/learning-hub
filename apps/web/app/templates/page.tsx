'use client'

/**
 * /templates: design a study page template and keep drafts on this device.
 *
 * The page root is the registered surface, the same shape the other studio routes use
 * (`app/sites/page.tsx`, `app/self-explanation/page.tsx`): the studio settles in once on arrival,
 * and the studio itself owns the header, the translator and the API calls (#2584).
 */
import React from 'react'
import { TemplateStudio } from '@/components/template-studio/TemplateStudio'
import { MotionSurface } from '@/motion'

export default function TemplatesPage() {
  return (
    <MotionSurface id="templates.page" as="div" className="space-y-5 pb-8">
      <TemplateStudio />
    </MotionSurface>
  )
}
