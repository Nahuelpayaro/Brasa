# Data Layer

## Resumen

Capa de acceso a datos que sigue el patrón Repository + Store, adaptado a Next.js 16 App Router.

## Contexto

El proyecto evolucionó desde un acceso directo a la base de datos hacia una separación clara entre componentes cliente y servidor. La decisión de usar Repository Pattern + Store se tomó para:

1. Eliminar antipatterns como `isServer()` branching
2. Permitir inyección de dependencias (server vs browser client)
3. Mantener APIs consistentes para mutations

## Estructura

```
┌─────────────────────────────────────────────────────────────────┐
│  CLIENT COMPONENTS ('use client')                               │
│  asados-list.tsx, asado-form.tsx, standalone-divisora.tsx     │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  asados-store.ts                                                │
│  Funciones de dominio para cliente                              │
│  - Solo hace fetch a API routes                                 │
│  - NO accede directamente a la base de datos                   │
│  - Recibe tipos desde lib/types.ts                             │
└─────────────────────────────────────────────────────────────────┘
                              │ fetch /api/...
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  API ROUTES (app/api/*/route.ts)                               │
│  Responsabilidades:                                             │
│  - Validación de input (Zod schemas)                           │
│  - Crear Supabase server client                                │
│  - Delegar al repository                                        │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  REPOSITORIES (lib/*-repository.ts)                            │
│  Acceso directo a la base de datos                              │
│  - Recibe el Supabase client como parámetro                    │
│  - Mapeo de datos DB → tipos TypeScript                       │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  SUPABASE (PostgreSQL + Storage)                                │
└─────────────────────────────────────────────────────────────────┘
```

## Repository Pattern

### Estructura Típica

```typescript
import { supabase } from '@/lib/supabase'
import type { SupabaseClient } from '@supabase/supabase-js'

type Client = SupabaseClient

export async function getAsados(client: Client = supabase): Promise<Asado[]> {
  const { data, error } = await client
    .from('asados')
    .select('*, asistentes(nombre)')
    .order('numero', { ascending: false })

  if (error) throw error
  return (data ?? []).map(mapToAsado)
}
```

### Por qué recibe el client como parámetro

```
API Route (server)                 Server Component
     │                                  │
     ▼                                  ▼
createSupabaseServerClient()  →  repository(client)
     │                                  │
     └──────────────┬───────────────────┘
                    ▼
               repository.getAsados(client)
                    │
                    ▼
              Supabase (server)
```

## Store Pattern

```typescript
// lib/asados-store.ts
export async function getAsados(): Promise<Asado[]> {
  return get<{ asados: Asado[] }>('/api/asados').then((res) => res.asados)
}

export async function saveAsado(asado: Asado): Promise<void> {
  return post('/api/asados', asado)
}
```

## API Routes

```typescript
// app/api/asados/route.ts
export async function GET() {
  const supabase = await createSupabaseServerClient()
  const asados = await getAsados(supabase)
  return NextResponse.json({ asados })
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient()
  const payload = asadoWriteSchema.parse(await request.json())
  await saveAsado(payload, supabase)
  return NextResponse.json({ ok: true })
}
```

## Archivos Existentes

```
lib/
├── asados-store.ts          # Store: funciones para cliente
├── asados-repository.ts     # Repository: CRUD asados
├── contactos-repository.ts  # Repository: CRUD contactos
├── divisiones-repository.ts # Repository: CRUD divisiones
├── estadisticas-service.ts  # Servicio: cálculos agregados
├── supabase.ts              # Browser client factory
└── supabase-server.ts       # Server client factory
```

## Agregar Nueva Entidad

### 1. Repository

```typescript
// lib/mi-entidad-repository.ts
export async function getMiEntidad(client: Client = supabase): Promise<MiEntidad[]> {
  const { data, error } = await client.from('mi_entidad').select('*')
  if (error) throw error
  return data ?? []
}
```

### 2. API Route

```typescript
// app/api/mi-entidad/route.ts
export async function GET() {
  const supabase = await createSupabaseServerClient()
  const data = await getMiEntidad(supabase)
  return NextResponse.json(data)
}
```

### 3. Store (opcional)

```typescript
// lib/asados-store.ts
export async function getMiEntidad(): Promise<MiEntidad[]> {
  return get<MiEntidad[]>('/api/mi-entidad')
}
```

## Historial

> Este historial sincroniza con las observaciones guardadas en Engram.

| Fecha | Observación Engram | Cambio | Razón |
|-------|-------------------|--------|-------|
| 2026-03-29 | [[engram:architecture/data-layer\|Refactored data layer architecture]] | Reescritura completa de asados-store.ts y repositories | Eliminar antipattern isServer(), hardcoded browserClient en server context |

## Sincronización con Engram

**topic_key para este nodo:** `architecture/data-layer`

Para agregar información:
1. Guardar observación en Engram con `topic_key: "architecture/data-layer"`
2. Agregar entrada en la tabla de historial arriba
3. Actualizar sección relevante con detalles de la observación

## Decisiones Relacionadas

- [[nodes/architecture|Architecture Overview]]
- [[edges/relationships|Decisiones de datos]]

## Recursos

- Skill: [[../.agents/skills/data-layer/SKILL|Data Layer Pattern]]
- Skill: [[../.agents/skills/architecture/SKILL|Architecture Pattern]]
