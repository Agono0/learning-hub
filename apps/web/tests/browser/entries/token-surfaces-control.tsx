/**
 * The control for token-surfaces.mjs: it imports the component and renders only a marker, never
 * rendering the component at all. If this fails the same way the real spec does, the failure is
 * module evaluation - the import - and not the component.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { OutlineProgressView } from '../../../src/components/OutlineProgressView'

void OutlineProgressView
createRoot(document.getElementById('root')!).render(<p id="marker">marker only</p>)
