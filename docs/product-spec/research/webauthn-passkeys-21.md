> Bro approved-research delivery (7 approved URLs only, all consumed). Raw credit only, no unique-feature credit. RFC parts are own-word summaries, reuse conditions unresolved. Not independently tested. Request logs kept. Data only.

# Chunk 21: WebAuthn Level 3: passkey mechanics missing from our PKCE work (v3)

Research chunk for question Q4. The seven exact content URLs listed in `17-prefetch-ledger-v2.md` were approved for retrieval at 01:59:52 EET on 2026-11-29, and that approval was reconfirmed at 02:00:02 EET; ledger v4 (`19-prefetch-ledger-v4.md`) narrowed the HTTP question only, so it does not bear on this one. The page below is the WebAuthn entry in that approved list. Retrieval stayed inside that exact URL: no search, no follow-on links, no other pages on the domain. This file grants no access; it records only what was read. Retrieved 2026-11-29, summarized in my own words with no verbatim reuse. Nothing implemented or tested.

Parent IDs here are a citation scheme, the stable IDs each bullet carries so a later file can reference it: `S-21-SCOPE`, `S-21-RP`, `S-21-UV`, `S-21-CER`, `S-21-CONF`, `S-21-ERR`, `S-21-DECOM`, `S-21-P1`.

## 0. What this version corrects

- v3 changes wording only: the opening statement is now a neutral access statement, and internal routing wording is removed. No sourced claim, gap or count changed.
- v1's counts line said the page was "read in full through a browser session". The browser session made the full document text available, about 592,000 characters, but only named passages were extracted from it. Section 2 states exactly what was read and what was not, and the counts line is fixed.
- v1's comparison table said a passkey private key is "never exported". The source wording is narrower: the credential private key is expected never to be exposed to any other party, not even the owner of the authenticator. v1 also missed that the same page defines backup eligibility, under which a multi-device credential's key material can be present on another authenticator. The claim is now stated with that limit, and the gap note that said backup flags were unread is corrected: the definitions were read, the backup-state section they point to was not.
- v1's error table put the resident-key and user-verification clause under InvalidStateError. In the held excerpt that clause sits immediately before InvalidStateError with its own error name cut off, so the attribution was not supported. Section 7 now separates what the text attributes from what it does not.
- v1's table described PKCE as proving "control of the browser session", which the held PKCE material does not say. Section 8 corrects the row and reframes the RP ID comparison as a design proposal rather than a replacement.
- Nothing was refetched for v2 or v3. Every correction comes from the page text and extraction results already held.

## 1. Request log (EET), reconciled

| Time     | URL                               | Result                                                                                                             |
| -------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 02:00:11 | https://www.w3.org/TR/webauthn-3/ | Plain page fetch, cut at 50,231 bytes                                                                              |
| 02:00:40 | https://www.w3.org/TR/webauthn-3/ | Same URL opened in a browser session; full document text available (about 592,000 characters), not read end to end |
| 02:00:43 | same URL                          | Targeted extraction: RP ID scope passage, opening of section 5.1, and the section 5.1.3 exception list             |
| 02:00:45 | same URL                          | Targeted extraction: UserVerificationRequirement enumeration                                                       |
| 02:00:47 | same URL                          | Targeted extraction: credential source items and index entries                                                     |

No other requests. No follow-on links, no search engine, no code reading.

## 2. Read scope, exactly

What the plain fetch held (50,231 bytes):

- `[S-21-SCOPE] [S]` Section 1 Introduction, including 1.1 roadmap, 1.2 use cases (consumer multi-device credentials, workforce single-device credentials, other configurations), 1.3 sample API usage scenarios (registration, registration with a user-verifying platform authenticator, authentication, aborting an operation, decommissioning), and 1.4 platform-specific guidance.
- `[S-21-SCOPE] [S]` Section 2 Conformance, including 2.1 user agents, 2.1.1 enumerations as string types, 2.2 authenticators, 2.2.1 FIDO U2F backwards compatibility, 2.3 relying parties, 2.4 all conformance classes.
- `[S-21-SCOPE] [S]` Section 3 Dependencies, and section 4 Terminology from its start up to the entry for transports, which is where the cut falls.

What the browser session supplied:

- `[S-21-SCOPE] [S]` The RP ID scope passage, the secure-context sentence, and the opening of section 5.1 PublicKeyCredential Interface.
- `[S-21-SCOPE] [S]` The section 5.1.3 exception list for credential creation: InvalidStateError, NotSupportedError, SecurityError, NotAllowedError, and the start of TypeError.
- `[S-21-SCOPE] [S]` The UserVerificationRequirement enumeration with all three values and their descriptions.
- `[S-21-SCOPE] [S]` Credential source items, and index entries that point to section 6.1.3 Credential Backup State and section 10.1.4 for the PRF extension. Index entries only: neither section's text was read.

What was not read:

- `[S-21-SCOPE] [U]` Section 5 beyond the pieces above: the option dictionaries in 5.4, the creation and assertion algorithms in 5.1.3 and 5.1.4, the client capability enumeration, and the JSON forms.
- `[S-21-SCOPE] [U]` Section 6 authenticator model, including 6.1.3 Credential Backup State in full, storage modality, and the authenticator operations.
- `[S-21-SCOPE] [U]` Section 7 ceremony steps in full; only the one-sentence definition of the registration ceremony and its pointer to 7.1 were read.
- `[S-21-SCOPE] [U]` Section 8 attestation statement formats, section 9 and 10 extension definitions, algorithm identifiers, and the IDL index.

## 3. Licence, as observed

- Page checked: https://www.w3.org/Consortium/Legal/copyright-documents, retrieved 01:58:03 EET.
- What it says: permission is granted to copy and distribute the document for any purpose without fee or royalty, provided the required notice is included; no right to create modifications or derivatives is granted, except that derivative works and portions may be prepared and distributed to facilitate implementation, with notice, and publishing such derivatives as a technical specification is prohibited.
- Scope: that reading is limited to the W3C document licence as checked; it is not a statement about any other material on w3.org.

## 4. Coverage against the type matrix

| Type                      | Coverage in this chunk                                                                                                |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| 4 security/privacy        | Partial. Credential scoping, verification and error states only; no threat model, no attestation, no recovery design. |
| 12 onboarding             | Partial. Registration ceremony and decommissioning only.                                                              |
| 13 product bilingual/i18n | Not addressed.                                                                                                        |
| All other types           | Not addressed by this chunk.                                                                                          |

## 5. Relying Party Identifier

- `[S-21-RP] [S]` A credential is scoped to a Relying Party Identifier (RP ID); the client supplies that RP ID to the authenticator for all operations, and the authenticator ensures a credential created by a Relying Party can only be used in operations requested by the same RP ID.
- `[S-21-RP] [S]` Separating the origin from the RP ID lets one Relying Party serve multiple origins.
- `[S-21-RP] [S]` The API is exposed only to callers in secure contexts; for web contexts that means a secure transport established without errors.
- `[S-21-RP] [S]` A SecurityError is raised when the effective domain is not a valid domain, or when `rp.id` is neither equal to nor a registrable domain suffix of the effective domain, in the case where the client does not support related origin requests or their validation fails.
- `[S-21-RP] [P]` For our app this is a different binding from the redirect-URI check in OAuth: the RP ID scope is enforced by the authenticator, while a redirect URI is matched by the authorization server. Section 8 treats it as an alternative design, not a replacement.

## 6. User verification

- `[S-21-UV] [S]` The requirement is an enumeration with exactly three values: `required`, `preferred`, `discouraged`.
- `[S-21-UV] [S]` With `required`, the ceremony fails overall if the response does not carry the UV flag, and the client MUST return an error when user verification cannot be performed.
- `[S-21-UV] [S]` With `preferred`, the Relying Party prefers verification but does not fail the operation without it. With `discouraged`, it does not want verification used, for example to keep the interaction short.
- `[S-21-UV] [S]` A Relying Party may require verification for some operations and not others, which is why the requirement is expressed per ceremony rather than per account.
- `[S-21-UV] [S]` The specification notes the enumeration is deliberately not referenced in its IDL, because that would block new values; where these values appear elsewhere they are typed as strings, so implementations must handle unknown values.

## 7. Ceremonies, credentials and error states

- `[S-21-CER] [S]` Registration is the ceremony where a user, a Relying Party and the user's client platform, with at least one authenticator, create a public key credential bound to a user account; it includes a test of user presence or user verification, and after success the user can be authenticated by an authentication ceremony.
- `[S-21-CER] [S]` Registration is initiated by the Relying Party calling the credential creation operation with a public-key argument; the page points to section 7.1 for the ceremony itself, which was not read.
- `[S-21-CER] [S]` A credential source records the RP ID it is scoped to, determined by the `rp.id` parameter of the creation call.
- `[S-21-CER] [S]` The user handle is nullable in general but MUST always be populated for discoverable credentials.
- `[S-21-CER] [S]` Other UI information, such as a display name, is mutable and SHOULD NOT be bound in a way that prevents updating it.
- `[S-21-CER] [S]` Authenticators that only support the FIDO U2F attestation statement format have no way to store a user handle, so the returned user handle is always null. This is a conformance note, not a read of the attestation format itself.

| Error                          | Documented cause, as the held excerpt states it                                                                                                                    |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `[S-21-ERR]` InvalidStateError | The authenticator used in the ceremony recognised an entry in the excluded-credentials list after the user consented to registering a credential                   |
| `[S-21-ERR]` NotSupportedError | No entry in the public-key parameter list had a type of public-key, or the authenticator did not support any of the signature algorithms offered                   |
| `[S-21-ERR]` SecurityError     | Effective domain was not a valid domain, or `rp.id` was not equal to or a registrable domain suffix of it, with related-origin support absent or validation failed |
| `[S-21-ERR]` NotAllowedError   | Catch-all covering many causes, including the user cancelling out of the ceremony; some causes are documented in the specification, others are client-specific     |
| `[S-21-ERR]` TypeError         | The options argument was not a valid creation options value, or the user id was empty                                                                              |

- `[S-21-ERR] [U]` A clause saying that a required resident key with no supporting authenticator, or required user verification with no authenticator able to perform it, is an error appears immediately before the InvalidStateError entry in the held excerpt, with its own error name cut off by the extraction. I do not attribute it to a named error; a later read of section 5.1.3 in full would settle it.

## 8. Conformance points worth knowing

- `[S-21-CONF] [S]` The specification defines three conformance classes, user agents, authenticators and relying parties, each specified so that conforming members are secure against non-conforming or hostile members of the others.
- `[S-21-CONF] [S]` A conforming user agent may implement the algorithms however it likes as long as the result is indistinguishable from the specified result.
- `[S-21-CONF] [S]` All CBOR produced by conforming members must use the CTAP2 canonical encoding, and decoders should reject non-canonical CBOR and duplicate map keys.
- `[S-21-DECOM] [S]` Decommissioning is described as entirely server-side and needs no support from this API. Three documented cases: the user reports an authenticator lost or stolen and the server deletes that credential; the server deregisters a credential for inactivity; the user deletes the credential on the authenticator itself, after which it cannot produce assertions and the server later deregisters it for inactivity.
- `[S-21-DECOM] [S]` In the lost-credential case the server shows the registered credentials with the friendly names configured at registration, and from then on the deleted credential is not offered and its assertions are rejected.

## 9. What this adds over the PKCE work, corrected

| Question                                 | PKCE work (chunk 14 and 09-decomp-14)                                                                             | WebAuthn, as far as this chunk read it                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| What binds the credential to the service | A registered redirect URI, matched at the authorization endpoint, plus the verifier checked at the token endpoint | An RP ID scope enforced by the authenticator                                                                                                                                                                                                                                                                                                                                                                                |
| What the client proves                   | Possession of the code verifier issued to the client that started the flow                                        | Presence, and optionally verification, at the authenticator                                                                                                                                                                                                                                                                                                                                                                 |
| Where the secret lives                   | A per-flow verifier in the app, exchanged for tokens                                                              | A credential private key bound to its managing authenticator, expected never to be exposed to any other party, not even the authenticator's owner. Backup eligibility, read in the terminology, allows a multi-device credential's key material to be present on another authenticator through peer-to-peer sync, cloud sync, local network sync or manual import/export, so "never leaves the device" would be too strong. |
| Failure states                           | Verifier mismatch, redirect mismatch, cancellation                                                                | Five named error types, including one for a mismatched RP ID                                                                                                                                                                                                                                                                                                                                                                |

- `[S-21-CER] [P]` The two mechanisms bind different things: PKCE ties an authorization code to the client that requested it, while an RP ID ties a credential to a domain scope. For our app the choice is a design decision, and a passkey does not by itself replace the token exchange that PKCE protects.

## 10. Proposed place in our app, design only

- `[S-21-P1] [P]` Model passkey registration and sign-in as separate ceremonies with separate requirement settings, because the source defines the verification requirement per operation.
- `[S-21-P1] [P]` Store the RP ID we intend to use as configuration, and treat a SecurityError as a configuration bug rather than a user error, since it means our RP ID does not match the effective domain.
- `[S-21-P1] [P]` Require discoverable credentials only where we need username-less sign-in, because that requirement can fail outright on authenticators that do not support it.
- `[S-21-P1] [P]` Build the account settings screen around the server-side decommissioning cases, since the source puts lost-authenticator removal and inactivity deregistration entirely on the server.
- `[S-21-P1] [P]` Treat unknown enumeration values as valid input rather than as errors, because the source expects values to grow and types them as strings for that reason.

Acceptance criteria, all unexecuted:

1. `[S-21-P1] [P]` A registration attempted with an RP ID that is not a registrable suffix of the effective domain fails as SecurityError and is logged as a config fault. Unexecuted.
2. `[S-21-P1] [P]` With verification required, an authenticator that cannot verify produces a clean failure rather than a silent downgrade. Unexecuted.
3. `[S-21-P1] [P]` Username-less sign-in works only where a discoverable credential exists, and the UI offers an identifier step otherwise. Unexecuted.
4. `[S-21-P1] [P]` Deleting a credential on the server removes it from the offered list and its assertions are rejected. Unexecuted.
5. `[S-21-P1] [P]` A response carrying an unknown enumeration value is handled without an error. Unexecuted.

## 11. Gaps

- `[U]` Attestation conveyance, attestation statement formats and their trust models were not read; the page was held only up to a pointer to section 8.
- `[U]` Extensions were not read. Only index entries for the PRF extension were seen, and an index entry is not a specification of behaviour.
- `[U]` Backup eligibility and backup state are read only as terminology definitions. Section 6.1.3, where the flags and their consequences for synced passkeys are specified, was not read, so this chunk does not describe how a synced passkey is created, moved or revoked.
- `[U]` The creation and assertion algorithms in sections 5.1.3 and 5.1.4 were not read, so the error table above is a list of documented causes, not a statement of when each is thrown in sequence.
- `[U]` Nothing was tested; every statement is documentation-derived.
- `[U]` Reuse conditions: W3C document licence as quoted above; no wider claim.

## 12. Counts

- Pages read: 1, read in part. The full document text was available in the browser session, but only the sections listed in section 2 were read; the page was never read end to end.
- Line count: the file's own `wc -l` count is reported alongside it.
