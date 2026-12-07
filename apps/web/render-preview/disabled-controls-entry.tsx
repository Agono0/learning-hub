/**
 * Browser harness for the disabled state of the button family (a11y audit #3172, row 11).
 *
 * One button per row, in a fixed order - primary, secondary, ghost, danger, bare, each followed by
 * its disabled twin - so a shot's text bands map to variants by position and the enabled/disabled
 * pairs can be measured against each other. `?lang=ar` flips direction for the RTL pass.
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import { Button } from '../src/ui/Button'

const params = new URLSearchParams(window.location.search)
const lang = params.get('lang') === 'ar' ? 'ar' : 'en'
document.documentElement.lang = lang
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
window.localStorage.setItem('language.locale', JSON.stringify(lang))

const VARIANTS = ['primary', 'secondary', 'ghost', 'danger', 'bare'] as const

createRoot(document.getElementById('root')!).render(
  <div className="mx-auto max-w-2xl space-y-3 p-4">
    {VARIANTS.map((variant) => (
      <div key={variant} className="space-y-3">
        <Button variant={variant}>{variant} enabled</Button>
        <Button variant={variant} disabled>
          {variant} disabled
        </Button>
      </div>
    ))}
  </div>,
)
