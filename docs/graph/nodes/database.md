# Database Schema

## Schema Real (verificado via Supabase MCP)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              AUTH (Better Auth)                            │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────────┐               │
│  │ auth.users  │◄───│ asados     │    │ asado_members   │               │
│  │             │    │ owner_id   │    │ user_id         │               │
│  └─────────────┘    └─────────────┘    └─────────────────┘               │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  asados                                                                        │
│  ─────────────────────────────────────────────────────────────────────────── │
│  id           UUID PRIMARY KEY DEFAULT gen_random_uuid()                     │
│  numero       INT UNIQUE                                                     │
│  fecha        DATE                                                           │
│  lugar        TEXT                                                           │
│  notas        TEXT NULLABLE                                                  │
│  fotos        TEXT DEFAULT '{}'                                              │
│  monto_total  NUMERIC DEFAULT 0                                               │
│  owner_id     UUID → auth.users.id (nullable)                                │
│  created_at   TIMESTAMPTZ DEFAULT now()                                      │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
           ┌────────────────────────┼────────────────────────┐
           ▼                        ▼                        ▼
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│   asistentes     │  │     gastos      │  │   divisiones     │
│ ─────────────────│  │ ─────────────────│  │ ─────────────────│
│ id UUID PK       │  │ id UUID PK      │  │ id UUID PK       │
│ asado_id FK      │  │ asado_id FK     │  │ nombre TEXT      │
│ nombre TEXT      │  │ nombre TEXT     │  │ total NUMERIC    │
│                  │  │ monto_total     │  │ created_at       │
│                  │  │ created_by FK  │  │ asado_id FK      │
│                  │  │                │  │                  │
│ CASCADE DELETE   │  │                │  │                  │
└──────────────────┘  └──────────────────┘  └────────┬─────────┘
                                                    │
                                                    ▼
                                          ┌─────────────────────────┐
                                          │ division_participantes  │
                                          │ ─────────────────────── │
                                          │ id UUID PK             │
                                          │ division_id FK         │
                                          │ nombre TEXT            │
                                          │ monto NUMERIC DEFAULT 0│
                                          └─────────────────────────┘
```

## Tablas

| Tabla | Propósito | RLS |
|-------|-----------|-----|
| `asados` | Entidad central del asado | ✅ |
| `asistentes` | Nombres de asistentes al asado | ✅ |
| `gastos` | Desglose de gastos por persona | ✅ |
| `contactos` | Agenda de contactos con aliases | ✅ |
| `divisiones` | Divisiones de gastos | ✅ |
| `division_participantes` | Participantes de cada división | ✅ |
| `profiles` | Perfil de usuario (better-auth) | ✅ |
| `asado_members` | Miembros/invitados a un asado | ✅ |

## Foreign Keys

| Desde | FK | Hacia |
|-------|-----|-------|
| `asados.owner_id` | → | `auth.users.id` |
| `asistentes.asado_id` | → | `asados.id` (CASCADE) |
| `gastos.asado_id` | → | `asados.id` (CASCADE) |
| `gastos.created_by` | → | `auth.users.id` |
| `divisiones.asado_id` | → | `asados.id` |
| `division_participantes.division_id` | → | `divisiones.id` (CASCADE) |
| `asado_members.asado_id` | → | `asados.id` (CASCADE) |
| `asado_members.user_id` | → | `auth.users.id` |
| `asado_members.invited_by` | → | `auth.users.id` |
| `profiles.id` | → | `auth.users.id` |

## Separación de Conceptos

### asados.monto_total
Lo que costó el asado en sí (carne, carbón, etc.). Se guarda directamente en la tabla `asados`.

### gastos
Desglose por persona para la **divisora de gastos**. Registra quién puso cuánto del gasto total del grupo (puede incluir bebidas, postre, extras).

**Son dos conceptos distintos que NO se deben mezclar.**

## Auth con Better Auth

El proyecto usa Better Auth en lugar de Supabase Auth nativo. Tablas relacionadas:
- `auth.users` → referenciada por `owner_id`, `created_by`, `user_id`
- `profiles` → extensión de usuario con `nombre`, `username`

## RLS (Row Level Security)

Todas las tablas tienen RLS habilitado. Policies definidas:
- `asados`: owner puede ver/modificar sus asados
- `asistentes`, `gastos`, `divisiones`: se accede via asado padre
- `contactos`: usuario ve sus propios contactos
- `asado_members`: miembros del asado pueden ver

## Índices Sugeridos

```sql
CREATE INDEX idx_asados_owner_id ON asados(owner_id);
CREATE INDEX idx_asados_fecha ON asados(fecha DESC);
CREATE INDEX idx_gastos_asado_id ON gastos(asado_id);
CREATE INDEX idx_divisiones_asado_id ON divisiones(asado_id);
```

## Historial

| Fecha | Cambio | Razón |
|-------|--------|-------|
| 2026-03-29 | Agregada tabla `division_participantes` | Normalización de divisiones |
| 2026-03-29 | Agregada tabla `asado_members` | Sistema de invitaciones |
| 2026-03-29 | Migración a Better Auth | Ver [[../../better-auth/MIGRATION-SUPABASE-BETTER-AUTH]] |

## Sincronización con Engram

**topic_key para este nodo:** `database/schema`

## Decisiones Relacionadas

- [[nodes/data-layer|Data Layer]]
- [[../../better-auth/MIGRATION-SUPABASE-BETTER-AUTH|Migración Better Auth]]

## Recursos

- [Supabase Schema](https://supabase.com/dashboard/project/_/database/tables)
- [RLS Policies](https://supabase.com/dashboard/project/_/database/policies)
