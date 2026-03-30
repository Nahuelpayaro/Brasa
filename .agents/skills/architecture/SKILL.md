---
name: architecture
description: Patron arquitectonico del proyecto. Usar cuando se trabaje en cambios de estructura, refactors, o se necesite entender como se organiza el codigo.
---

# Architecture Pattern

## Visión General

La aplicación sigue una **arquitectura por capas** adaptada a Next.js 16 App Router:

```
┌─────────────────────────────────────────────────────────────────┐
│                      CLIENT COMPONENTS                           │
│   'use client' → Components que renderizan UI y manejan estado   │
│   Ejemplo: asados-list.tsx, asado-form.tsx                     │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      asados-store.ts                             │
│   Capa de acceso para componentes cliente                         │
│   - Funciones de dominio (getAsados, saveAsado, etc.)          │
│   - Solo hace fetch a API routes                               │
│   - NO accede directamente a la base de datos                  │
│   Pattern: [[data-layer/store]]                                 │
└─────────────────────────────────────────────────────────────────┘
                              │ fetch /api/...
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      API ROUTES                                  │
│   app/api/*/route.ts                                           │
│   Responsabilidades:                                             │
│   - Autenticación (donde aplique)                              │
│   - Validación de input (Zod schemas)                          │
│   - Crear Supabase server client                                │
│   - Delegar al repository                                       │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      REPOSITORIES                                │
│   lib/*-repository.ts                                           │
│   Acceso directo a la base de datos                              │
│   - Recibe el Supabase client como parámetro                    │
│   - Mapeo de datos DB → tipos TypeScript                       │
│   Pattern: [[data-layer/repository]]                            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      SUPABASE                                    │
│   PostgreSQL + Storage                                          │
└─────────────────────────────────────────────────────────────────┘
```

## Contexto Server

Para Server Components (páginas que no usan 'use client'):

```
┌─────────────────────────────────────────────────────────────────┐
│                      SERVER COMPONENTS                           │
│   app/page.tsx, estadisticas/page.tsx                          │
│                              │                                   │
│                              ▼                                   │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │                    REPOSITORY                             │   │
│   │   Recibe createSupabaseServerClient() como parámetro    │   │
│   │   Acceso directo (más performante, sin overhead HTTP)    │   │
│   └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## Reglas de Capa

| Contexto | Usa | Nunca |
|----------|-----|--------|
| Client Components | `asados-store.ts` | `*repository.ts` directamente |
| API Routes | `*repository.ts` | `asados-store.ts` |
| Server Components | `*repository.ts` | `asados-store.ts` |

## Skills Relacionados

- [[data-layer]] - Patrón de datos detallado
- [[../frontend-design/SKILL|Frontend Design]] - UI/UX patterns
- [[../vercel-react-best-practices/SKILL|React Best Practices]] - Performance

## Archivos Clave

```
lib/
├── asados-store.ts          # Store para cliente
├── asados-repository.ts     # Repository asados
├── contactos-repository.ts   # Repository contactos
├── divisiones-repository.ts # Repository divisiones
├── supabase.ts              # Browser client
├── supabase-server.ts       # Server client factory
└── types.ts                # Tipos TypeScript

app/
├── page.tsx                 # Server component (usa repository directo)
├── api/
│   ├── asados/route.ts     # CRUD asados
│   ├── gastos/route.ts      # CRUD gastos
│   ├── contactos/route.ts   # CRUD contactos
│   └── ...
```

## Agregar Nueva Entidad

Ver: [[../docs/graph/nodes/data-layer|Data Layer - Agregar Entidad]]
