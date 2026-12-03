import { SessionsStudio } from '@/components/SessionsStudio'
import { SessionReportPanel } from '@/components/focus/SessionReportPanel'

export default function SessionsPage() {
  return (
    <>
      <SessionsStudio />
      <div className="mx-auto w-full max-w-3xl px-4 pb-8">
        <SessionReportPanel />
      </div>
    </>
  )
}
