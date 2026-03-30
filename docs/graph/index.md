# Knowledge Graph - Brasa App

Mapa de conocimiento interconectado del proyecto.

## Nodos

### Arquitectura
- [[nodes/architecture|Architecture Overview]] - Vista general de la estructura del proyecto
- [[nodes/data-layer|Data Layer]] - Capa de acceso a datos (Repository + Store)
- [[nodes/supabase-pattern|Supabase Pattern]] - Cómo usamos Supabase (clients, auth, storage)
- [[nodes/component-pattern|Component Pattern]] - Server vs Client components

### Dominio
- [[nodes/asado-entity|Asado Entity]] - El asado como concepto central
- [[nodes/divisora|Divisora de Gastos]] - Separación de gastos entre participantes
- [[nodes/contactos|Contactos]] - Gestión de contactos y sugerencias

### Infraestructura
- [[nodes/api-routes|API Routes]] - Endpoints REST y su propósito
- [[nodes/database|Database Schema]] - Estructura de tablas y relaciones
- [[nodes/validacion|Validación]] - Zod schemas y validación de input

## Aristas (Relaciones)

Ver: [[edges/relationships|Relaciones entre nodos]]

## Entry Points

| Para... | Ver... |
|---------|--------|
| Entender la estructura general | [[nodes/architecture]] |
| Trabajar con datos | [[nodes/data-layer]] |
| Agregar una nueva feature | [[nodes/architecture]] → [[nodes/data-layer]] |
| Resolver problemas de datos | [[nodes/supabase-pattern]] |

## Skills del Sistema

Los skills en `.agents/skills/` contienen patrones técnicos autocontenidos:

- [[../.agents/skills/architecture/SKILL|Architecture Skill]] - Patrón arquitectónico
- [[../.agents/skills/data-layer/SKILL|Data Layer Skill]] - Patrón de datos
- [[../.agents/skills/frontend-design/SKILL|Frontend Design Skill]] - UI/UX patterns
- [[../.agents/skills/vercel-react-best-practices/SKILL|React Best Practices]] - Performance

## Docs Externos

- [[../better-auth/MIGRATION-SUPABASE-BETTER-AUTH|Migración Better Auth]] - Decisión de arquitectura de auth
