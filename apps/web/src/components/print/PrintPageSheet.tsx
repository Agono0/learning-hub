'use client'

/**
 * The page sheet, drawn at `/print` (spec 06.95 DSG-9500 to DSG-9501).
 *
 * It is the same sheet `/pages/print` has always drawn - `PrintView`, which plans each page's blocks,
 * keeps a short block whole, carries the page's name on the first sheet and its address at the foot
 * of every sheet. There is one page print path in this tree and this is a second door to it, not a
 * second renderer: a copy here would be a sheet that drifts from the one the page canvas opens.
 *
 * The door is its own file so the dependency on `components/pages/PrintView` is one import in one
 * place. If that component moves or is split, this file is the only thing that has to change.
 */
import React from 'react'
import { PrintView } from '@/components/pages/PrintView'

export function PrintPageSheet() {
  return <PrintView />
}
