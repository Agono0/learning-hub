import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

// Reduced motion: the layer leaves without an exit animation, which happy-dom cannot finish.
vi.mock('@/lib/motion', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/motion')>()),
  motionOK: () => false,
}))

afterEach(cleanup)

function Harness(props: {
  onAction?: () => void
  onOpenChange?: (open: boolean) => void
  open?: boolean
  variant?: 'accent' | 'destructive'
}) {
  return (
    <AlertDialog open={props.open} onOpenChange={props.onOpenChange}>
      <AlertDialogTrigger>zq-open</AlertDialogTrigger>
      <AlertDialogContent title="zq-title" description="zq-desc">
        <AlertDialogCancel>zq-cancel</AlertDialogCancel>
        <AlertDialogAction variant={props.variant} onClick={props.onAction}>
          zq-go
        </AlertDialogAction>
      </AlertDialogContent>
    </AlertDialog>
  )
}

describe('AlertDialog', () => {
  it('renders nothing while closed and an alertdialog named by its title once opened', async () => {
    render(<Harness />)
    expect(screen.queryByRole('alertdialog')).toBeNull()
    fireEvent.click(screen.getByText('zq-open'))
    const dialog = await screen.findByRole('alertdialog', { name: 'zq-title' })
    expect(dialog.getAttribute('aria-describedby')).toBeTruthy()
    expect(document.body.textContent).toContain('zq-desc')
  })

  it('cancel closes without running the action', async () => {
    const onAction = vi.fn()
    render(<Harness onAction={onAction} />)
    fireEvent.click(screen.getByText('zq-open'))
    await screen.findByRole('alertdialog')
    fireEvent.click(screen.getByText('zq-cancel'))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
    expect(onAction).not.toHaveBeenCalled()
  })

  it('the action runs its handler and closes the dialog', async () => {
    const onAction = vi.fn()
    render(<Harness onAction={onAction} />)
    fireEvent.click(screen.getByText('zq-open'))
    await screen.findByRole('alertdialog')
    fireEvent.click(screen.getByText('zq-go'))
    expect(onAction).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  })

  it('a controlled dialog follows `open` and reports the request to close', async () => {
    const onOpenChange = vi.fn()
    const { rerender } = render(<Harness open={false} onOpenChange={onOpenChange} />)
    expect(screen.queryByRole('alertdialog')).toBeNull()
    rerender(<Harness open onOpenChange={onOpenChange} />)
    await screen.findByRole('alertdialog')
    fireEvent.click(screen.getByText('zq-cancel'))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    // Controlled: the parent did not close it, so it stays.
    expect(screen.getByRole('alertdialog')).toBeTruthy()
  })

  it('the destructive variant changes the action fill, the default stays accent', async () => {
    render(<Harness open variant="destructive" />)
    await screen.findByRole('alertdialog')
    expect(screen.getByText('zq-go').className).toContain('bg-rose-500')
    cleanup()
    render(<Harness open />)
    await screen.findByRole('alertdialog')
    expect(screen.getByText('zq-go').className).toContain('bg-hub-accent')
    expect(screen.getByText('zq-go').className).not.toContain('bg-rose-500')
  })
})
