'use client'

import { createContext } from 'react'
import type { RefHandlers } from './contract'

/** Lets drawn blocks reach the host's link handlers without threading props. */
export const RefHandlersContext = createContext<RefHandlers | null>(null)
