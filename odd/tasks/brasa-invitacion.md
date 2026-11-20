# Brasa: invitación y cuenta

Branch `feat/brasa-invitacion`, base `origin/main` bc49a18. Blockers 4 and 5 of `~/OpenBot/Shared/brasa/AUDITORIA.md`.
Parallel work: Dev 2 on `feat/brasa-security` owns API permissions, dependencies (Next, better-auth upgrade), Cloudinary, `package.json`, `app/api/asados/route.ts`, `app/api/asados/[id]/route.ts`, `app/api/asados/[id]/access/route.ts`, `app/api/asados/members/route.ts`, photos routes, contactos, divisiones, `next.config.mjs`, and `updateAsado`/`deleteAsado`/autocomplete queries in `lib/asados-repository.ts`. Do not edit those.

## Specs

- S1 "Que un participante ya tomado o vinculado no se pueda reclamar". A participant with `userId` or `guestClaimId` cannot be claimed again; the claim is atomic (two concurrent guests: exactly one wins, the other gets 409).
- S2 "invitación que vence y se puede revocar". New group invites expire 30 days after creation. The owner can revoke the group link; the next GET/POST creates a new token. Revoked or expired tokens answer 410 on GET and claim. Guests who already claimed keep access (their access is bound to `guestClaimId`, not to the group token).
- S3 "Usuario logueado que entra por invitación: se une sin 404 y queda vinculado." A logged-in user who claims gets `participant.userId = user.id` (no guest cookie) and the asado detail loads. If that user is already linked to another participant of the same asado, the claim answers 409 and the UI sends them to the asado.
- S4 "Invitado sin cuenta: al final ("ver tu parte", "guardar tus asados") crea cuenta en un paso y conserva su lugar en el asado." The guest view shows a CTA to create an account; after sign-up (or login) the guest-claimed participant gets linked to the new user (`userId` set, guest claim cleared, cookie deleted), and their gastos and photos stay on the same participant.
- S5 "Recuperar contraseña y verificación de email (proveedor de mail: proponé Resend, sin crear cuenta ni claves; dejalo listo para que Nahuel cargue la clave)." Forgot-password page, reset-password page, link from login. Verification email on sign-up. Mail through Resend HTTP API via `fetch` with `RESEND_API_KEY` and `EMAIL_FROM`; without the key, the link is logged to the server console in development and sending fails loudly in production.
- S6 "Rate limit guardado en la base; contraseña mínima de 8." Better Auth rate limit enabled with a Prisma-backed custom storage (`rate_limits` table), stricter rules for sign-in, sign-up, password reset. `minPasswordLength: 8` on the server and the same rule in the client forms.
- S7 "Tests por cada caso." One vitest test per rule above, through the lib public functions with fake db clients.

Done when (verbatim from PM): "un invitado sin cuenta confirma, carga su gasto, crea cuenta y conserva su lugar; un logueado entra por link sin 404; dos invitados no pueden tomar el mismo participante; tests verdes; PR abierto."

## Tasks

- T1 (S1, S2, S3, S7) invitation claim hardening, expiry, revoke, logged-in linking. Route: inline. Status: done. Commits: 94a90a3, 883c2ec, 4ff006c.
- T2 (S4, S7) guest to account conversion. Route: inline. Status: done. Commits: 94a90a3, 883c2ec.
- T3 (S5, S6, S7) auth: mailer, reset, verification, rate limit storage, min 8. Route: inline. Status: done. Commit: a3a1741.
- T4 migration `invite_claims_and_rate_limit`. Route: parent. Status: done (approved by Nahuel 20/11, local only; production after PR review). Commit: dba94d9.
- T5 end-to-end check against a disposable local Postgres, PR. Route: parent. Status: done, e2e 47/47 on 4ff006c.

## Log

- L1 (PM, 20/11, verbatim excerpt): "Tu parte: INVITACIÓN Y CUENTA (bloqueantes 4 y 5 de la auditoría): Que un participante ya tomado o vinculado no se pueda reclamar; invitación que vence y se puede revocar. Usuario logueado que entra por invitación: se une sin 404 y queda vinculado. Invitado sin cuenta: al final ("ver tu parte", "guardar tus asados") crea cuenta en un paso y conserva su lugar en el asado. Recuperar contraseña y verificación de email (proveedor de mail: proponé Resend, sin crear cuenta ni claves; dejalo listo para que Nahuel cargue la clave). Rate limit guardado en la base; contraseña mínima de 8. Tests por cada caso. NO toques permisos de la API, dependencias ni Cloudinary."
- L2 Migration proposed to PM, waiting for OK. Email verification proposed as non-blocking (pending PM decision); implement non-blocking behind `requireEmailVerification: false` so it can be flipped.
- L3 `.env.example` is blocked for agents by the safety policy; env vars are documented in `docs/email-y-cuenta.md` instead.
- L4 Writers could not run: subagent writers only accept worktrees of the session clone and the session runs outside the repo; implemented inline.
- L5 Evidence 20/11: `pnpm test` 48 passed; `tsc --noEmit` clean; `pnpm lint` clean; `pnpm build` OK; e2e smoke against disposable Postgres 16 + local Neon proxy (migration applied only there) 46/46 PASS: 7-char password 400, guest claims, second guest 409, concurrent claims 200/409, guest loads expense, guest signs up and keeps participant and expense, logged-in claim links account and detail answers 200, second claim 409 ALREADY_LINKED, revoke gives new token and old 410, claimed guest keeps access, non-owner revoke 403, expired 410, verification email on sign-up, reset flow end to end, token reuse 400, sign-in 429 after 5 attempts with the counter in `rate_limits` (key `ip|path`).
- L6 Dev 2 suggested relaxing the `getAsadoDetailById` filter for guests; not needed: logged-in claims now set `userId`, so the existing filter matches. Not touched.
- L7 PM 20/11 (Nahuel): migration "Aprobada", local only; email verification "No bloqueante".
- L8 Native review review-d59ca8c06ed30164 (risk, resilience, reliability) on dba94d9..08a6110: one blocking finding (legacy guest cookies dropped on deploy), fixed in 883c2ec; approved and acknowledged. Advisory findings fixed in 4ff006c: control characters in redirects, guest reopening the link, asado id lost in a same-user race, atomic link regeneration, max password length on reset. Open follow-ups: owner can release a guest-held spot; confirm before linking a guest cookie on login on shared devices; prune old rate_limits rows; route-level tests. Review mode was then set off for this clone by someone else, so 4ff006c is covered by tests and e2e, not by native review.
- L9 Evidence on 4ff006c: pnpm test 54 passed, tsc clean, lint clean, e2e 47/47 against disposable Postgres with the committed migrations.
- L10 PM 20/11: PR #1 (security) merged to main as ba0ad4b. Integrated by merging main into the branch (force-push is blocked by policy; tree identical to the verified rebase): vitest.config.ts now uses Dev 2's `tests/stubs/server-only.ts` (own stub removed) and keeps the fake DATABASE_URL. better-auth 1.7.27 requires `consume(key, rule)` on custom rate limit storage; reimplemented as a row-locked transaction (248d829). Evidence after rebase: tsc clean, 117 tests, lint 0 errors (warnings are React Compiler rules from the upgrade, mostly pre-existing in asado-detail-page), build OK, e2e 48/48 including 8 simultaneous sign-ins from one IP → exactly 5 pass.
