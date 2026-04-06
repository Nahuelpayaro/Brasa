# Data Layer

## Estado Actual

> **Activo**: Repository + Store sobre Prisma  
> **Histórico**: patrones de Supabase client/server client quedan como contexto de migración, no como práctica vigente.

## Resumen

La capa de datos sigue el patrón **Repository + Store** adaptado a Next.js 16 App Router:

- **Client Components** → usan `asados-store.ts`
- **API Routes** → validan, resuelven auth/access, llaman repositories
- **Repositories** → usan Prisma directo vía `lib/prisma.ts`

## Estructura activa

```
Client Components
   │
   ▼
asados-store.ts
   │ fetch /api/*
   ▼
API Routes
   │
   ▼
lib/*-repository.ts
   │
   ▼
Prisma Client (lib/prisma.ts)
   │
   ▼
Neon Postgres
```

## Repository Pattern activo

### Responsabilidades

- ejecutar queries/mutations con Prisma
- mapear DB → tipos de UI/compatibilidad cuando haga falta
- encapsular reglas de persistencia por agregado

### Ejemplos activos

- `lib/asados-repository.ts`
- `lib/asado-participants-repository.ts`
- `lib/asado-members-repository.ts`
- `lib/gastos-prisma-repository.ts`
- `lib/contactos-repository.ts`
- `lib/divisiones-repository.ts`

## Store Pattern activo

`lib/asados-store.ts` sigue siendo la fachada cliente para mantener contratos estables en la UI.

Ejemplos:

```typescript
export async function getAsados(): Promise<Asado[]> {
  return get<{ asados: Asado[] }>('/api/asados').then((res) => res.asados)
}

export async function saveAsado(asado: Asado): Promise<void> {
  return post('/api/asados', asado)
}
```

## API Routes activas

Responsabilidades:

- validar input con Zod
- resolver auth/access con Better Auth + helpers de acceso
- delegar a repositories Prisma
- preservar, cuando conviene, el shape que la UI ya consume

## Compatibilidad actual

- algunas rutas todavía devuelven campos planos (`fotos`, `asistentes`) por estabilidad de UI
- el detalle del asado ya agrega payload rico (`participants`, `members`, `photosMeta`, `gastos`)
- la dirección es reducir flattening sin romper microinteracciones

## Histórico

- `createSupabaseServerClient()` y repositories que recibían Supabase client ya no son el patrón activo
- Drizzle tampoco forma parte del runtime activo

## Decisiones relacionadas

- [[nodes/architecture|Architecture Overview]]
- [[nodes/database|Database Schema]]
- [[edges/relationships|Decisiones de datos]]
