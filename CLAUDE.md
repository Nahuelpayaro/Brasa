# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto
App para registrar asados, asistentes y gastos. Incluye divisora de gastos.
Usuario objetivo: argentinos 20-40 años, tech-savvy medio.

## Stack
- Next.js 16 con App Router
- Supabase (base de datos + almacenamiento de fotos, sin auth)
- Tailwind CSS v4 + shadcn/ui
- TypeScript (strict mode habilitado, no ignorar errores de build)
- pnpm

## Comandos
- Dev: `pnpm dev`
- Build: `pnpm build`
- Variables de entorno en `.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Arquitectura

### Capas principales
- **`lib/asados-store.ts`** — toda la lógica de acceso a Supabase. Funciones: `getAsados`, `getAsadoById`, `getNextNumero`, `saveAsado`, `updateAsado`, `deleteAsado`, `getGastos`, `saveGastos`, `getEstadisticas`. Mantener estos nombres.
- **`lib/types.ts`** — tipos TypeScript globales.
- **`lib/supabase.ts`** — cliente Supabase con anon key.
- **`lib/utils.ts`** — helpers: `cn()` para merge de clases, `formatearFecha()` para parsear fechas sin problemas de timezone.

### Patrón de componentes
Los Server Components (`app/page.tsx`, `app/nuevo/page.tsx`) solo renderizan layout + componentes hijos. Los Client Components (`'use client'`) hacen los fetches directamente a las funciones de `asados-store.ts` mediante `useEffect`. No hay API routes intermedias para datos (salvo `/api/upload` para fotos).

### Fotos
Las fotos se suben a Supabase Storage via `POST /api/upload` (recibe `FormData`, retorna `{ urls: string[] }`). Las URLs se guardan como array en la columna `fotos` de la tabla `asados`.

### Base de datos (Supabase)
```
asados:     id (UUID), numero (INT UNIQUE), fecha (DATE), lugar, notas, fotos (TEXT[]), monto_total (NUMERIC), created_at
asistentes: id, asado_id (FK → asados, CASCADE DELETE), nombre
gastos:     id, asado_id (FK → asados, CASCADE DELETE), nombre, monto_total (NUMERIC)
```

### Separación de conceptos importante
- `asados.monto_total` = lo que costó el asado en sí (carne, carbón, etc.). Se guarda directamente en la tabla `asados`.
- Tabla `gastos` = desglose por persona para la **divisora de gastos**. Registra quién puso cuánto del gasto total del grupo (puede incluir bebidas, postre, extras). Son dos conceptos distintos que NO se deben mezclar.

Los queries usan joins: `.select('*, asistentes(nombre), gastos(id, nombre, monto_total)')`.

## Rutas existentes (no romper)
- `/` — lista de asados
- `/nuevo` — formulario de creación
- `/asado/[id]` — detalle + eliminación
- `/estadisticas` — dashboard con métricas agregadas

## Reglas
- TypeScript strict: nunca usar `any`, nunca ignorar errores de build
- Mantener nombres de funciones existentes en `asados-store.ts`
- No usar localStorage, todo va a Supabase
- Componentes UI de shadcn/ui cuando sea posible
- `cn()` de `lib/utils.ts` para merge de clases Tailwind
- `next.config.mjs` tiene `images.unoptimized: true`; no usar `<Image>` de Next.js con optimización
- Normalizar nombres de asistentes al guardar: trim + primera letra mayúscula
- Mobile-first: diseñar siempre para 390px primero, luego escalar con md: y lg:. Touch targets mínimo 44px.

## Flujo de trabajo
- **Branches:** nunca trabajar directamente en main. Cada feature o fix va en una rama `feature/nombre` o `fix/nombre`. Hacer merge a main solo cuando está probado en preview.
- **Deploy:** el flujo es local → push a feature branch → URL preview de Vercel → merge a main → producción. Nunca pushear directo a main durante desarrollo.
- **Comunicación:** antes de cada acción importante (crear rama, hacer commit, pushear, mergear) avisar brevemente qué va a hacer y por qué. Ejemplo: "Voy a crear la rama `feature/autocomplete` y pushear para generar una URL de preview en Vercel."

## Limitaciones conocidas
- `getEstadisticas()` trae todos los asados para calcular stats (no escala a miles de registros, aceptable para el uso actual)
- `getNextNumero()` puede tener race condition con concurrencia simultánea (mitigado con UNIQUE constraint en `numero`)
