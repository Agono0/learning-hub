import React from 'react'
export function IconButton({
  label,
  size,
  disabled,
  onClick,
  children,
}: {
  label: string
  size?: string
  disabled?: boolean
  onClick?: () => void
  children?: React.ReactNode
}) {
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
