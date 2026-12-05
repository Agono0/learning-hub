import React from 'react'
// Layout-neutral stand-in for MotionSurface: same element, same className, no animation.
export function MotionSurface({ as: As = 'div', className, children }: any) {
  return <As className={className}>{children}</As>
}
