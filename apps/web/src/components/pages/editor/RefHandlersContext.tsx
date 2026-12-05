'use client'

import { createContext } from 'react'
import type { DigitDisplay } from '@learning-hub/core/blocks/editor-prefs'
import type { RefHandlers } from './contract'

/** Lets drawn blocks reach the host's link handlers without threading props. */
export const RefHandlersContext = createContext<RefHandlers | null>(null)

/** How digits are drawn in the editor's read views (the member's editor preference, COL-1213). */
export const DigitDisplayContext = createContext<DigitDisplay>('typed')
