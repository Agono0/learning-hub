/** The review page's Coherence Priming dialog, exactly as the page composes it. */
import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/ui'
import { BreathingCoherenceStudio } from '@/components/BreathingCoherenceStudio'

function Host() {
  const [open, setOpen] = useState(true)
  return (
    <div style={{ padding: 16, fontFamily: 'system-ui' }}>
      <button type="button" onClick={() => setOpen(true)}>
        Open priming
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          title="Coherence priming"
          description="0.1 Hz baroreflex resonance breathing"
          className="max-w-2xl"
        >
          <BreathingCoherenceStudio
            targetDurationSeconds={8}
            onCompleteSession={() => {}}
            onNavigateToReview={() => setOpen(false)}
          />
          <DialogFooter>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Close and return to review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<Host />)
