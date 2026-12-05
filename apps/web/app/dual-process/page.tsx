/**
 * Learning HUB — Dual-Process Diagnostic & Cognitive Forcing Studio Page
 *
 * Route: /dual-process
 */

'use client'

import React from 'react'
import { DualProcessStudio } from '@/components/DualProcessStudio'
import { MotionSurface } from '@/motion'

export default function DualProcessPage() {
  return (
    <MotionSurface id="dual-process.page" as="div" className="min-h-screen">
      <DualProcessStudio />
    </MotionSurface>
  )
}
