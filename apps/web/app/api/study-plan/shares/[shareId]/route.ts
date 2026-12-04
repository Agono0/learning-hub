// Route shim: the implementation lives in the runtime-neutral handler (@/server/handlers/study-plan/shares/[shareId]).
export { PATCH, DELETE } from '@/server/handlers/study-plan/shares/[shareId]/route'

export const runtime = 'nodejs'
