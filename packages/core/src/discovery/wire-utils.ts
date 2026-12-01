/**
 * Small re-exports so responders and caches import matching helpers from one place
 * (spec 26 DISC-006).
 */
export { questionMatchesClass, questionMatchesType, recordTypeCode } from './wire'
export { rdataFingerprint } from './cache'
