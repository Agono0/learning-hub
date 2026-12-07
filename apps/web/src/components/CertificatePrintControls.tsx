'use client'

/**
 * AS-BUILT (MKT-604, LMS-231): the certificate's print controls, driven by the plan in
 * `@/lib/certificate-export`. The button runs only when the plan allows it, a blocked
 * sheet needs the per-export acknowledgement, and the sheet's file name is shown so the
 * saved file is recognisable. Nothing here prints on its own.
 */
import React from 'react'
import { Printer } from 'lucide-react'
import { Button, Callout } from '@/ui'
import { printCertificateSheet, type CertificateExportPlan } from '@/lib/certificate-export'

export function CertificatePrintControls({
  plan,
  acknowledged,
  onAcknowledge,
  label,
}: {
  plan: CertificateExportPlan
  acknowledged: boolean
  onAcknowledge: (next: boolean) => void
  label: string
}) {
  const blocking = plan.issues.filter((issue) => issue.severity === 'block')
  return (
    <div className="space-y-3 print:hidden" data-testid="certificate-print-controls">
      {plan.issues.length > 0 ? (
        <Callout tone={plan.status === 'blocked' ? 'danger' : 'warning'}>
          <ul className="list-disc space-y-1 ps-5 text-sm">
            {plan.issues.map((issue, i) => (
              <li key={`${issue.code}-${issue.token ?? i}`}>{issue.message}</li>
            ))}
          </ul>
        </Callout>
      ) : null}

      {plan.note ? <p className="text-sm text-tertiary">{plan.note}</p> : null}
      {plan.floorNote ? (
        <p className="text-sm text-tertiary" data-testid="certificate-print-floor">
          {plan.floorNote}
        </p>
      ) : null}

      {blocking.length > 0 && !plan.canPrint ? (
        <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(e) => onAcknowledge(e.target.checked)}
          />
          <span>Print anyway, with these warnings acknowledged for this copy only</span>
        </label>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="ghost"
          disabled={!plan.canPrint}
          icon={<Printer className="h-4 w-4" />}
          onClick={() => printCertificateSheet(plan)}
        >
          {label}
        </Button>
        <span className="font-mono text-xs text-tertiary" data-testid="certificate-file-name">
          {plan.fileName}
        </span>
      </div>
    </div>
  )
}
