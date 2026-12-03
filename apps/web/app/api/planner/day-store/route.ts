// Route shim — the implementation lives in the runtime-neutral handler
// (@/server/handlers/planner/day-store/route). Both methods are forwarded: the handler answers GET
// and PUT, and a shim that re-exported only GET would leave the write side answering 405.
export { GET, PUT } from '@/server/handlers/planner/day-store/route'

export const runtime = 'nodejs'
