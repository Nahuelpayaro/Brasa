# Architecture Overview

## Estado Actual

> **Activo**: Neon + Prisma + Better Auth + Cloudinary  
> **Histórico**: Supabase/Drizzle quedan solo como referencia de migración en docs viejas.

## Stack activo

- **Framework**: Next.js 16 con App Router
- **Base de datos**: Neon Postgres
- **ORM / acceso**: Prisma
- **Auth**: Better Auth sobre Prisma
- **Fotos**: Cloudinary + metadata en Prisma
- **UI**: Tailwind CSS v4 + shadcn/ui + Radix UI
- **Validación**: Zod

## Arquitectura por capas

```
┌─────────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                           │
│  Server Components + Client Components                         │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      APPLICATION LAYER                          │
│  asados-store.ts (cliente)  +  app/api/* (server)              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    DATA ACCESS LAYER                            │
│  lib/*-repository.ts  +  lib/prisma.ts                         │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     ACTIVE DATA SOURCES                         │
│  Neon Postgres (domain/auth) + Cloudinary (assets)             │
└─────────────────────────────────────────────────────────────────┘
```

## Flujo principal

### Cliente → API → Prisma

1. Client Component usa `asados-store.ts`
2. Store hace fetch a `app/api/*`
3. API route valida input, resuelve auth/access
4. Repository Prisma ejecuta la operación
5. La response vuelve con shape compatible para la UI

### Server Component → Prisma

1. Server Component importa repository
2. Repository usa `lib/prisma.ts`
3. Prisma consulta Neon
4. Server Component renderiza con datos ya listos

## Decisiones activas

- **Compatibilidad progresiva de UI**: la UI todavía puede consumir `fotos: string[]` o `asistentes: string[]`, pero la fuente real es Prisma.
- **Participantes primero**: `AsadoParticipant` es el eje para invitados, gastos propios, fotos y membresía vinculada.
- **Auth unificado**: Better Auth reemplaza al auth legado; ya no hay runtime activo de Supabase Auth.

## Histórico

- La arquitectura previa con Supabase/Drizzle se considera **histórica**.
- Puede seguir apareciendo en docs de migración, pero no describe el runtime activo.

## Navegación

- [[index|Volver al mapa]]
- [[data-layer|Data Layer detallado]]
- [[database|Database Schema]]
