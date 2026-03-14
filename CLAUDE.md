# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto
App para registrar asados, asistentes y gastos. Incluye divisora de gastos.
Usuario objetivo: argentinos 20-40 años, tech-savvy medio.

## Stack
- Next.js 15 con App Router
- Supabase (base de datos, sin auth)
- Tailwind CSS + shadcn/ui
- TypeScript
- pnpm
- Vercel Blob (almacenamiento de fotos)

## Comandos
- Dev: `pnpm dev`
- Build: `pnpm build`
- Variables de entorno en `.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `BLOB_READ_WRITE_TOKEN`

## Arquitectura

### Capas principales
- **`lib/asados-store.ts`** — toda la lógica de acceso a Supabase. Funciones: `getAsados`, `getAsadoById`, `getNextNumero`, `saveAsado`, `updateAsado`, `deleteAsado`, `getEstadisticas`. Mantener estos nombres.
- **`lib/types.ts`** — tipos TypeScript globales (interfaz `Asado` con campos: id, numero, fecha, lugar, asistentes, montoTotal, notas, fotos, createdAt).
- **`lib/supabase.ts`** — cliente Supabase con anon key.

### Patrón de componentes
Los Server Components (`app/page.tsx`, `app/nuevo/page.tsx`) solo renderizan layout + componentes hijos. Los Client Components (`'use client'`) hacen los fetches directamente a las funciones de `asados-store.ts` mediante `useEffect`. No hay API routes intermedias para datos (salvo `/api/upload` para fotos).

### Fotos
Las fotos se suben a Vercel Blob via `POST /api/upload` (recibe `FormData`, retorna `{ urls: string[] }`). Las URLs se guardan como array en la columna `fotos` de la tabla `asados`.

### Base de datos (Supabase)
```
asados:     id (UUID), numero (INT), fecha (DATE), lugar, notas, fotos (TEXT[]), created_at
asistentes: id, asado_id (FK), nombre
gastos:     id, asado_id (FK), nombre, monto_total (NUMERIC)
```
Los queries usan joins: `.select('*, asistentes(nombre), gastos(monto_total)')`. El borrado de asados es en cascada.

## Rutas existentes (no romper)
- `/` — lista de asados
- `/nuevo` — formulario de creación
- `/asado/[id]` — detalle + edición + eliminación
- `/estadisticas` — dashboard con métricas agregadas

## Reglas
- Mantener nombres de funciones existentes en `asados-store.ts`
- No usar localStorage, todo va a Supabase
- Componentes UI de shadcn/ui cuando sea posible
- `cn()` de `lib/utils.ts` para merge de clases Tailwind
- `next.config.mjs` tiene `images.unoptimized: true`; no usar `<Image>` de Next.js con optimización
