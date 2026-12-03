// Route shim — the implementation lives in the runtime-neutral handler (@/server/handlers/planner/day-store/route).
// GET and PUT take a Request only, so this is a plain re-export rather than an adapter.
export { GET, PUT } from '@/server/handlers/planner/day-store/route'

export const runtime = 'nodejs'
