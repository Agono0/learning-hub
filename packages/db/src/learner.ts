/**
 * The learner a local-only surface acts as.
 *
 * A device has one learner. Surfaces that open the device's own database with no request behind them -
 * the CLI, the MCP tools, the desktop worker, the local server - act as this learner, because there is
 * no principal to read. Anything serving a request takes the learner from the verified principal
 * instead (`requirePrincipal(req).actorId`, or `courseActor(req).actorId`) and must never fall back to
 * this constant: on a database shared by several learners that fallback is exactly the bug this name
 * exists to keep out of the request path, one learner's progress read as another's.
 *
 * The value matches the local-user convention the world and arena tables already use.
 */
export const LOCAL_LEARNER = 'default'
