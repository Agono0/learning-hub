// Route shim, the implementation lives in the runtime-neutral handler (@/server/handlers/goals/[id]/quotes/route).
export { GET, POST, DELETE } from '@/server/handlers/goals/[id]/quotes/route'

export const runtime = 'nodejs'
