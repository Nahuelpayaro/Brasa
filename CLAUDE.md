# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto
App para registrar asados, asistentes y gastos. Incluye divisora de gastos.
Usuario objetivo: argentinos 20-40 años, tech-savvy medio.

## Stack activo
- Next.js 16 con App Router
- Neon Postgres + Prisma ORM
- Better Auth
- Cloudinary para fotos
- Tailwind CSS v4 + shadcn/ui
- TypeScript (strict mode habilitado, no ignorar errores de build)
- pnpm

## Comandos
- Dev: `pnpm dev`
- Build: `pnpm build`
- Prisma: `pnpm db:generate`, `pnpm db:migrate`, `pnpm db:studio`
- Variables de entorno en `.env.local`: `DATABASE_URL`, `DIRECT_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` o `NEXT_PUBLIC_APP_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

## Arquitectura

### Capas principales
- **`lib/asados-store.ts`** — capa cliente que delega a API routes. Mantener estos nombres: `getAsados`, `getAsadoById`, `getNextNumero`, `saveAsado`, `updateAsado`, `deleteAsado`, `getGastos`, `saveGastos`, `getEstadisticas`.
- **`lib/*-repository.ts`** — acceso server-side a Prisma/Neon.
- **`lib/prisma.ts`** — singleton seguro de Prisma con Neon adapter.
- **`lib/types.ts`** — tipos TypeScript globales.
- **`lib/utils.ts`** — helpers: `cn()` para merge de clases, `formatearFecha()` para parsear fechas sin problemas de timezone.

### Patrón de componentes
Los Server Components pueden leer desde repositories Prisma cuando conviene. Los Client Components (`'use client'`) siguen usando `asados-store.ts` y API routes. No hay acceso cliente directo a la DB.

### Fotos
Las fotos nuevas usan Cloudinary con upload firmado y metadata en Prisma (`AsadoPhoto`). La UI todavía puede consumir `fotos: string[]` por compatibilidad.

### Base de datos activa
```
users / sessions / accounts / verifications: Better Auth
profiles:   userId, nombre, username, avatarPublicId
asados:     id, numero, fecha, lugar, notas, monto_total, owner_user_id, createdAt
asado_participants: id, asado_id, user_id?, nombre, normalized_name
asado_invites: id, asado_id, token, type, target_participant_id?, created_by_user_id?
asado_photos: id, asado_id, uploaded_by_user_id?, uploaded_by_participant_id?, cloudinary_public_id, secure_url
gastos:     id, asado_id, owner_participant_id?, nombre, monto_total, created_by_user_id?
contactos:  id, created_by_user_id?, nombre, alias, createdAt
divisiones: id, nombre, total, asado_id?, created_by_user_id?, createdAt
division_participants: id, division_id, participant_id?, nombre, monto
```

### Separación de conceptos importante
- `asados.monto_total` = lo que costó el asado en sí (carne, carbón, etc.). Se guarda directamente en la tabla `asados`.
- Tabla `gastos` = desglose por participante para la **divisora de gastos**. Registra quién puso cuánto del gasto total del grupo (puede incluir bebidas, postre, extras). Son dos conceptos distintos que NO se deben mezclar.

La UI todavía mantiene algunos campos de compatibilidad (`asistentes`, `fotos`), pero la fuente real es Prisma.

## Rutas existentes (no romper)
- `/` — lista de asados
- `/nuevo` — formulario de creación
- `/asado/[id]` — detalle + eliminación
- `/estadisticas` — dashboard con métricas agregadas

## Reglas
- TypeScript strict: nunca usar `any`, nunca ignorar errores de build
- Mantener nombres de funciones existentes en `asados-store.ts`
- No usar localStorage para persistencia de dominio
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
