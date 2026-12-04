import React from 'react'
export function IconButton({ label, size, disabled, onClick, children }: any) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={'ib ' + (size ?? 'md')}
    >
      {children}
    </button>
  )
}
