# Database Schema

## Estado Actual

> **Activo**: Neon Postgres + Prisma schema  
> **Histórico**: snapshots anteriores de Supabase/Auth/RLS quedan solo como referencia de migración.

## Modelo activo

### Auth / identidad

- `users`
- `sessions`
- `accounts`
- `verifications`
- `profiles`

Better Auth usa estas tablas sobre Prisma.

### Dominio principal

- `asados`
- `asado_participants`
- `asado_invites`
- `asado_photos`
- `gastos`
- `contactos`
- `divisiones`
- `division_participants`

## Relaciones clave

- `asados.owner_user_id` → `users.id`
- `asado_participants.asado_id` → `asados.id`
- `asado_participants.user_id` → `users.id` (nullable)
- `asado_invites.asado_id` → `asados.id`
- `asado_invites.target_participant_id` → `asado_participants.id` (nullable)
- `asado_photos.asado_id` → `asados.id`
- `asado_photos.uploaded_by_user_id` → `users.id` (nullable)
- `asado_photos.uploaded_by_participant_id` → `asado_participants.id` (nullable)
- `gastos.asado_id` → `asados.id`
- `gastos.owner_participant_id` → `asado_participants.id` (nullable)
- `divisiones.asado_id` → `asados.id` (nullable)
- `division_participants.division_id` → `divisiones.id`
- `division_participants.participant_id` → `asado_participants.id` (nullable)

## Separación de conceptos

### `asados.monto_total`

Costo del asado en sí:

- carne
- carbón
- insumos base

### `gastos`

Desglose de la divisora:

- bebidas
- postre
- extras
- quién puso cuánto

**No son el mismo concepto.**

## Modelo operativo actual

- `AsadoParticipant` es la entidad base de presencia/identidad dentro del asado
- un participante puede existir **con o sin cuenta**
- “miembros” en UI = participantes vinculados a `userId`
- fotos y gastos propios se atan a participante y/o usuario cuando aplica

## Fotos

La fuente activa de fotos es `asado_photos`:

- `cloudinary_public_id`
- `secure_url`
- metadata técnica
- ownership/auditing (`uploaded_by_user_id`, `uploaded_by_participant_id`)

La UI todavía puede consumir `fotos: string[]` por compatibilidad, pero eso ya es derivado.

## Histórico

- tablas/relaciones tipo `asistentes`, `asado_members`, `fotos TEXT[]` y patrones de RLS/Supabase deben considerarse **históricos** o de transición
- el runtime actual ya no toma Supabase como fuente de verdad

## Decisiones relacionadas

- [[nodes/architecture|Architecture Overview]]
- [[nodes/data-layer|Data Layer]]
- [[../../better-auth/MIGRATION-SUPABASE-BETTER-AUTH|Histórico: migración Better Auth]]
