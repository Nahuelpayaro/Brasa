# Architecture Overview

## Stack

- **Framework**: Next.js 16 con App Router
- **Base de datos**: Supabase (PostgreSQL)
- **UI**: Tailwind CSS v4 + shadcn/ui + Radix UI
- **Estado**: React hooks (useState, useCallback, useMemo)
- **Validación**: Zod
- **Estilos**: Design tokens con variables CSS

## Arquitectura por Capas

```
┌─────────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                           │
│                                                                 │
│  Server Components          Client Components                    │
│  ├─ app/page.tsx           ├─ asados-list.tsx                  │
│  ├─ estadisticas/page.tsx   ├─ asado-form.tsx                   │
│  └─ asado/[id]/page.tsx     └─ standalone-divisora.tsx          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      SERVICE LAYER                              │
│                                                                 │
│  ┌─────────────────┐              ┌─────────────────┐          │
│  │  asados-store   │              │   API Routes    │          │
│  │  (cliente)      │ ───fetch──► │  app/api/*      │          │
│  └─────────────────┘              └─────────────────┘          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    DATA ACCESS LAYER                             │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                    REPOSITORIES                          │    │
│  │  asados-repository.ts    │ contactos-repository.ts      │    │
│  │  divisiones-repository.ts │ ...                          │    │
│  └─────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      DATA SOURCE                                 │
│                                                                 │
│  Supabase PostgreSQL + Storage                                   │
└─────────────────────────────────────────────────────────────────┘
```

## Flujo de Request

### Cliente → Server (Lectura)

```
1. Component llama a store function (getAsados)
2. Store hace fetch a /api/asados
3. API Route recibe request
4. API Route crea Supabase server client
5. API Route llama a repository.getAsados(supabase)
6. Repository ejecuta query en Supabase
7. Repository mapea resultado a tipo TypeScript
8. Response sube por la cadena inversa
```

### Cliente → Server (Escritura)

```
1. Component llama a store function (saveAsado)
2. Store hace POST a /api/asados con body
3. API Route recibe request
4. API Route valida body con Zod schema
5. API Route crea Supabase server client
6. API Route llama a repository.saveAsado(payload, supabase)
7. Repository ejecuta insert en Supabase
8. Response sube confirmando éxito
```

### Server Component (Lectura Directa)

```
1. Server Component importa repository
2. Server Component crea Supabase server client
3. Server Component llama a repository.getAsados(supabase)
4. Repository ejecuta query
5. Server Component recibe datos y renderiza
```

## Principios de Diseño

1. **Separación de concerns**: Cada capa tiene una responsabilidad clara
2. **Inyección de dependencias**: Repositories reciben el cliente
3. **Tipado estricto**: Sin `any`, tipos en todos lados
4. **Consistencia**: Patrones uniformes entre entidades

## Decisiones de Arquitectura

Ver:
- [[edges/relationships|Decisión: Repository Pattern]]
- [[../better-auth/MIGRATION-SUPABASE-BETTER-AUTH|Decisión: Auth con Better Auth]]

## Navegación

- [[index|Volver al mapa]]
- [[data-layer|Data Layer detallado]]
- [[supabase-pattern|Supabase usage]]
