import React from 'react'
export function MotionSurface({ as: As = 'div', className, children }: any) {
  return <As className={className}>{children}</As>
}
export function MagneticPress({ children, className }: any) {
  return <span className={className}>{children}</span>
}
export function MotionItem({ children, className }: any) {
  return <div className={className}>{children}</div>
}
export function useSurfaceMotion() {
  return {
    animate: false,
    capability: { tier: 'off', reduced: true, coarse: false, saveData: false },
  }
}
