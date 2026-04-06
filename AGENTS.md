# AGENTS.md

This file provides guidance to Codex (Codex.ai/code) when working with code in this repository.

## Proyecto
App para registrar asados, asistentes y gastos. Incluye divisora de gastos.
Usuario objetivo: argentinos 20-40 años, tech-savvy medio.

## Stack activo
- Next.js 16 con App Router
- Neon Postgres + Prisma ORM
- **Better Auth** para autenticación
- Cloudinary para uploads de fotos
- Tailwind CSS v4 + shadcn/ui
- TypeScript (strict mode habilitado, no ignorar errores de build)
- pnpm

## Comandos
- Dev: `pnpm dev`
- Build: `pnpm build`
- Prisma: `pnpm db:generate`, `pnpm db:migrate`, `pnpm db:migrate:deploy`, `pnpm db:push`, `pnpm db:studio`
- Variables de entorno en `.env.local`: `DATABASE_URL`, `DIRECT_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` o `NEXT_PUBLIC_APP_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

## Arquitectura

**Para detalles completos ver:**
- [[docs/graph/index|Conocimiento interconectado]]
- [[.agents/skills/architecture/SKILL|Skill: Architecture]]
- [[.agents/skills/data-layer/SKILL|Skill: Data Layer]]

### Capas principales
- **`lib/asados-store.ts`** — lógica de acceso para Client Components. Funciones: `getAsados`, `getAsadoById`, `getNextNumero`, `saveAsado`, `updateAsado`, `deleteAsado`, `getGastos`, `saveGastos`, `getEstadisticas`. **Solo usa API routes, no accede directo a DB.**
- **`lib/*-repository.ts`** — acceso server-side a Prisma/Neon.
- **`lib/prisma.ts`** — singleton seguro de Prisma con adapter de Neon.
- **`lib/types.ts`** — tipos TypeScript globales.
- **`lib/utils.ts`** — helpers: `cn()` para merge de clases Tailwind, `formatearFecha()` para parsear fechas sin problemas de timezone.

### Patrón de componentes
- **Server Components** (`app/page.tsx`) → usan repositories Prisma directo cuando conviene.
- **Client Components** (`'use client'`) → usan `asados-store.ts` que delega a API routes.
- **API Routes** (`app/api/*`) → validan, resuelven auth/access y llaman a repositories Prisma.

### Fotos
Las fotos nuevas usan Cloudinary con upload firmado + registro de metadata en Prisma (`AsadoPhoto`). La UI todavía mantiene compatibilidad con `fotos: string[]` donde conviene, pero la fuente rica es `AsadoPhoto`.

### Base de datos activa (Neon + Prisma)

**Schema completo ver:** [[docs/graph/nodes/database|Database Schema]]

```
users / sessions / accounts / verifications: tablas Better Auth
profiles:     userId (FK → users), nombre, username, avatarPublicId, createdAt
asados:       id (UUID), numero (INT UNIQUE), fecha (DATE), lugar, notas,
              monto_total (DECIMAL), owner_user_id (FK → users), createdAt
asado_participants: id, asado_id (FK → asados), user_id (nullable FK → users), nombre, normalized_name
asado_invites: id, asado_id (FK → asados), token, type, target_participant_id, created_by_user_id, used_count
asado_photos: id, asado_id (FK → asados), uploaded_by_user_id, uploaded_by_participant_id,
              cloudinary_public_id, secure_url, metadata...
gastos:       id, asado_id (FK → asados), owner_participant_id (FK → asado_participants),
              nombre, monto_total (DECIMAL), created_by_user_id
contactos:    id, created_by_user_id, nombre, alias, createdAt
divisiones:   id, nombre, total (DECIMAL), asado_id, created_by_user_id, createdAt
division_participants: id, division_id (FK → divisiones), participant_id (nullable FK → asado_participants), nombre, monto
```

### Separación de conceptos importante
- `asados.monto_total` = lo que costó el asado en sí (carne, carbón, etc.). Se guarda directamente en la tabla `asados`.
- Tabla `gastos` = desglose por participante para la **divisora de gastos**. Registra quién puso cuánto del gasto total del grupo (puede incluir bebidas, postre, extras). Son dos conceptos distintos que NO se deben mezclar.

En compatibilidad de UI todavía puede aparecer `asistentes: string[]` o `fotos: string[]`, pero la composición rica sale de participantes/fotos/gastos en Prisma.

### Auth con Better Auth
El proyecto usa Better Auth sobre Prisma. Hay soporte para owner, participante logueado y guest participant por claim firmado en flujos nuevos.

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
- La UI todavía usa algunos campos de compatibilidad (`fotos`, `asistentes`) mientras adopta de a poco el payload enriquecido de Prisma.

## Knowledge Graph

Ver `docs/graph/index.md` para el mapa de conocimiento interconectado.

### Skills Disponibles
- `.agents/skills/architecture/SKILL.md` — patrón arquitectónico
- `.agents/skills/data-layer/SKILL.md` — patrón de datos
- `.agents/skills/frontend-design/SKILL.md` — diseño de interfaces
- `.agents/skills/vercel-react-best-practices/SKILL.md` — performance en React
- `.agents/skills/web-design-guidelines/SKILL.md` — accesibilidad y UX
- `.agents/skills/knowledge-sync/SKILL.md` — mantener knowledge graph actualizado
