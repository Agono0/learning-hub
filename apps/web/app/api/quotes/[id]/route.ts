// Route shim, the implementation lives in the runtime-neutral handler (@/server/handlers/quotes/[id]/route).
export { PUT, DELETE } from '@/server/handlers/quotes/[id]/route'

export const runtime = 'nodejs'
