/**
 * /api/capture/rules (spec 17.25, RLS-001 and RLS-002; migration 230).
 *
 * GET    -> { rules, conflicts }: the rule list in run order plus the conflicts the core flags
 *        (two rules filing overlapping captures to different courses), shown before saving.
 * POST   { condition, action } -> { ok, rule }. 400 with { error, code } when the core rules
 *        refuse (empty/too-long/duplicate/limit). A new rule runs last.
 * PATCH  { ruleKey, enabled } -> { ok: true } pauses or resumes one rule; 404 for an unknown key.
 * DELETE { ruleKey } -> { ok: true } removes a rule; its log entries stay so undo still works.
 *
 * Preview and undo are separate routes (./preview, ./undo) so this one stays CRUD-only. The same
 * authorization note as /api/saved-searches applies: requirePrincipal slots into withRoute when
 * the security lane lands it; no caller-supplied identity is read here.
 */
import { z } from 'zod'
import * as captureRulesRepo from '@learning-hub/db/repos/capture-rules'
import { detectCaptureConflicts } from '@learning-hub/core/capture/rules'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.rules' } as const

const conditionSchema = z.object({
  type: z.enum(['source', 'contains', 'has-tag']),
  value: z.string().max(400),
})
const actionSchema = z.object({
  type: z.enum(['add-tag', 'file-to-course', 'pin']),
  value: z.string().max(400).default(''),
})

const postSchema = z.object({ condition: conditionSchema, action: actionSchema })
const patchSchema = z.object({ ruleKey: z.string().min(1).max(64), enabled: z.boolean() })
const deleteSchema = z.object({ ruleKey: z.string().min(1).max(64) })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.rules' })
  const rules = captureRulesRepo.listRules()
  return Response.json({ rules, conflicts: detectCaptureConflicts(rules) })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.rules' })
  const body = await readJson(req, postSchema)
  const result = captureRulesRepo.addRule(body)
  if (!result.ok) {
    return Response.json({ error: result.error, code: result.error }, { status: 400 })
  }
  return Response.json({ ok: true, rule: result.rule }, { status: 201 })
})

export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.rules' })
  const body = await readJson(req, patchSchema)
  if (!captureRulesRepo.setRuleEnabled(body.ruleKey, body.enabled)) {
    return Response.json({ error: 'not-found', code: 'not-found' }, { status: 404 })
  }
  return Response.json({ ok: true })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'capture.rules' })
  const body = await readJson(req, deleteSchema)
  captureRulesRepo.removeRule(body.ruleKey)
  return Response.json({ ok: true })
})
