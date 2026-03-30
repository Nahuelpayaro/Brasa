---
name: data-layer
description: Patron de acceso a datos. Usar cuando se trabaje con queries, mutations, o se necesite agregar/modificar operaciones de base de datos.
---

# Data Layer Pattern

## Estructura

La capa de datos tiene dos componentes principales:

### 1. Repository (`lib/*-repository.ts`)

Accede directamente a la base de datos. **Recibe el cliente como parámetro.**

```typescript
import { supabase as browserClient } from '@/lib/supabase'
import type { SupabaseClient } from '@supabase/supabase-js'

type Client = SupabaseClient

export async function getAsados(client: Client = browserClient): Promise<Asado[]> {
  const { data, error } = await client
    .from('asados')
    .select('*, asistentes(nombre)')
    .order('numero', { ascending: false })

  if (error) throw error
  return (data ?? []).map(mapToAsado)
}

export async function saveAsado(asado: Asado, client: Client = browserClient): Promise<void> {
  // ... implementation
}
```

**Importante:** El parámetro `client` tiene valor por defecto `browserClient` para backwards compatibility, pero **siempre debe pasarse el server client desde API routes y server components**.

### 2. Store (`lib/asados-store.ts`)

Capa para componentes cliente. **Solo hace fetch a API routes.**

```typescript
export async function getAsados(): Promise<Asado[]> {
  return get<{ asados: Asado[] }>('/api/asados').then((res) => res.asados)
}

export async function saveAsado(asado: Asado): Promise<void> {
  return post('/api/asados', asado)
}
```

## Flujo de Datos

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Cliente    │ ──► │  API Route   │ ──► │  Repository  │
│  (store.ts)  │     │  (route.ts)  │     │ (*-repo.ts)  │
└──────────────┘     └──────────────┘     └──────────────┘
                            │                    │
                     crea server client     usa client
                     pasa a repo           recibe de route
```

## API Routes

Cada API route debe:

1. Crear el server client
2. Validar el input con Zod
3. Delegar al repository

```typescript
// app/api/asados/route.ts
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { getAsados, saveAsado } from '@/lib/asados-repository'
import { asadoWriteSchema } from '@/lib/server-operation-schemas'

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

## Server Components

Acceden directo al repository con server client:

```typescript
// app/page.tsx (Server Component)
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { getAsados } from '@/lib/asados-repository'

export default async function HomePage() {
  const supabase = await createSupabaseServerClient()
  const asados = await getAsados(supabase)
  
  return <AsadosList initialAsados={asados} />
}
```

## Agregar Nueva Entidad

### 1. Crear Repository

```typescript
// lib/mi-entidad-repository.ts
export async function getMiEntidad(client: Client = supabase) { ... }
export async function saveMiEntidad(data: MiEntidad, client: Client) { ... }
```

### 2. Crear/Actualizar API Route

```typescript
// app/api/mi-entidad/route.ts
export async function GET() {
  const supabase = await createSupabaseServerClient()
  return NextResponse.json(await getMiEntidad(supabase))
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient()
  const payload = miEntidadSchema.parse(await request.json())
  await saveMiEntidad(payload, supabase)
  return NextResponse.json({ ok: true })
}
```

### 3. Agregar al Store (si se necesita desde cliente)

```typescript
// lib/asados-store.ts
export async function getMiEntidad(): Promise<MiEntidad[]> {
  return get<MiEntidad[]>('/api/mi-entidad')
}
```

## Skills Relacionados

- [[architecture]] - Vista arquitectónica general
- [[../frontend-design/SKILL|Frontend Design]] - UI patterns
