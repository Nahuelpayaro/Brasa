# Brasa security hardening

Branch `feat/brasa-security`. Closes blockers 1, 3 and 9 of the 2026-11-20 audit (`~/OpenBot/Shared/brasa/AUDITORIA.md`).
Out of scope: invite/claim flow and account flow (password reset, email verification, rate limit), owned by another developer in parallel.

## Specs

- **S1** API permissions: "PUT/DELETE solo dueño; GET de asado, contactos, divisiones y autocompletado solo con acceso; /access sin datos; asadoId validado en divisiones".
  - `PUT /api/asados` and `DELETE /api/asados/[id]`: anonymous → 401; logged-in non-owner → 403 (or 404) and the asado is unchanged; owner → 200.
  - `GET /api/asados/[id]`: anonymous without a valid guest claim → 401/404 with no asado data; owner, linked participant and valid guest → 200.
  - `GET /api/contactos`, `GET /api/divisiones`: anonymous → 401; logged-in → only the caller's own rows.
  - `GET /api/asados/members?type=nombres|lugares` (autocomplete) and the global names in `GET /api/contactos/alias`: anonymous → 401; logged-in → only values from asados the caller owns or participates in.
  - `GET /api/asados/[id]/access`: when the caller has no access, respond with the role only, no `numero/lugar/fecha/ownerUserId`.
  - `POST/PUT /api/divisiones` with an `asadoId`: rejected (403) unless the caller has access to that asado.
- **S2** "tests de API por ruta (dueño, otro usuario, anónimo)": each route in S1 has tests for owner, other user and anonymous.
- **S3** "Actualizar Next (≥16.4.1), better-auth (≥1.7.7) y las transitivas con vulnerabilidades". Done when `pnpm audit` has no critical or high advisory for next or better-auth.
- **S4** "CI con lint, typecheck (después de prisma generate) y tests" (GitHub Actions), green.
- **S5** "Cloudinary endurecido y cabeceras de seguridad": image-only signed uploads with signed format/size limits; registered photo URL must be on the configured Cloudinary host and inside the asado folder; security headers (CSP, HSTS, frame-ancestors/X-Frame-Options, nosniff, Referrer-Policy).
- **S6** "Sacar .mcp.json del repo (agregar a .gitignore). NO uses el token."
- **S7** Done when: "tu smoke de seguridad (el de la auditoría) da 403/401 donde antes daba 200, pnpm audit sin críticas ni altas de next/better-auth, CI verde, PR abierto".

## Tasks

| ID | Specs | Route | Commit |
|---|---|---|---|
| T1 | S6 | inline | 81e30c0 |
| T2 | S1, S2 | inline (writer subagents cannot bootstrap here) | d803cc7 |
| T3 | S5 | inline | 60a9fdb |
| T4 | S3, S4 | inline | fb8868b, 076c651 |
| T5 | S7 | inline: smoke, audit, push, PR | |

## Log

- **L1** (Zoro, 20/11, verbatim): "Tu parte: SEGURIDAD (bloqueantes 1, 3 y 9 de tu auditoría): Permisos de la API: PUT/DELETE solo dueño; GET de asado, contactos, divisiones y autocompletado solo con acceso; /access sin datos; asadoId validado en divisiones; tests de API por ruta (dueño, otro usuario, anónimo). Actualizar Next (≥16.4.1), better-auth (≥1.7.7) y las transitivas con vulnerabilidades; CI con lint, typecheck (después de prisma generate) y tests. Cloudinary endurecido y cabeceras de seguridad. Sacar .mcp.json del repo (agregar a .gitignore). NO uses el token. Nahuel lo revoca en Supabase. NO toques la invitación ni el flujo de cuenta: eso lo hace Dev 3 en paralelo. Coordinen si tocan el mismo archivo (lib/asados-repository.ts probablemente): el que llega segundo rebasea. Reglas: rama feat/brasa-security en tu propio worktree, commits chicos, push de la rama y PR a main para que Nahuel revise. Nada contra la base de producción ni Vercel. Si una actualización rompe algo grande, frená y avisame. Terminado cuando: tu smoke de seguridad (el de la auditoría) da 403/401 donde antes daba 200, pnpm audit sin críticas ni altas de next/better-auth, CI verde, PR abierto. Fecha: mié 25/11."
- **L2** T1 done: `.mcp.json` untracked in 81e30c0 (already in `.gitignore`). Developers with a local `.mcp.json` must back it up before pulling, since git removes tracked files deleted upstream.
- **L3** T2: 33 route tests written first (16 RED for the right reason), then fixed; 45/45 green. Access is checked in the routes through `lib/api-authz.ts`; `getAsadoDetailById` untouched (Dev 3 owns it).
- **L4** T3: Cloudinary upload API has no per-request max file size, so the 10 MB cap stays client-side. CSP keeps `'unsafe-inline'` for scripts because Next.js App Router and next-themes inject inline scripts; nonce-based CSP via `proxy.ts` is a follow-up. `upgrade-insecure-requests` left out (breaks `next start` over plain http locally; HSTS covers production).
- **L5** T4: pnpm audit 106 (6 critical, 50 high) -> 4 (3 moderate, 1 low, dev tooling only). zod 3 -> 4 was needed (advisory only fixed in 4.6.6); `vite` added as an explicit devDependency because pnpm overrides do not reach auto-installed peers. eslint-config-next 16.4 adds React Compiler rules (`react-hooks/refs`, `set-state-in-effect`, `preserve-manual-memoization`) that flag 26 existing sites; downgraded to warnings, refactor is a follow-up.
- **L6** T5 smoke (local build + disposable Postgres, `main` vs this branch): every step that returned 200 on `main` for an anonymous or foreign caller now returns 401/403/400; owner and guest flows still work; security headers present. Browser check: signup on `/registro` hydrates and lands on `/` with no CSP violations.
- **L7** Native review: the full branch exceeded the review context budget (lockfile), so the code slice `81e30c0..60a9fdb` was reviewed with Nahuel's consent (lineage `review-da0e3b00171b810d`, lenses risk + reliability). One blocking finding (generic error messages were an unrequested contract change) was corrected in 3b9293f, but the targeted validator rejected the correction and the lineage stopped as escalated (`native_stop_required`): maintainer decision pending. Non-blocking findings handled in 4c98956 (decode guard, participant/404 tests, repository scoping tests); the rest are documented in the PR.
- **L8** Delivery shape: feature-branch-chain. One PR to main as Zoro asked, reviewed commit by commit: 1223 authored lines (lockfile excluded) in work-unit commits (API authz, Cloudinary/headers, deps, CI, error-message correction, tests, docs).
