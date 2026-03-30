# Relaciones entre Nodos

Mapa de conexiones entre los nodos de conocimiento.

## Arquitectura → Data Layer

```
architecture
    │
    ├──► data-layer
    │         │
    │         └──► Cada decisión de arquitectura tiene impacto en data layer
    │
    └──► [[nodes/supabase-pattern|supabase-pattern]]
              │
              └──► Repositories usan Supabase client
```

**Decisión clave**: La arquitectura elige Repository Pattern → Data Layer implementa Repository Pattern con Supabase.

## Data Layer → Infraestructura

```
data-layer
    │
    ├──► [[nodes/api-routes|api-routes]]
    │         │
    │         └──► Store delega a API Routes
    │
    └──► [[nodes/database|database]]
              │
              └──► Repositories ejecutan queries en database
```

**Decisión clave**: Separation of concerns → API Routes validan, Repositories acceden.

## Dominio → Arquitectura

```
asado-entity
    │
    ├──► [[nodes/architecture|architecture]]
    │         │
    │         └──► Asado es el aggregate root
    │
    └──► [[nodes/data-layer|data-layer]]
              │
              └──► asados-repository.ts maneja el CRUD
```

**Decisión clave**: Asado como entidad central → Estructura de archivos refleja esto.

## Validación → Data Layer

```
validacion
    │
    └──► [[nodes/data-layer|data-layer]]
              │
              └──► Zod schemas se usan en API Routes antes de llamar repositories
```

**Decisión clave**: Fail fast → Validar en la boundary (API Route) antes de tocar DB.

## Skills → Nodos

```
Skills (.agents/skills/)
    │
    ├──► architecture/SKILL.md ──► [[nodes/architecture]]
    │                              (pattern técnico → documentación)
    │
    ├──► data-layer/SKILL.md ──► [[nodes/data-layer]]
    │                              (pattern técnico → documentación)
    │
    └──► frontend-design/SKILL.md ──► [[nodes/component-pattern]]
                                       (UI pattern → documentación)
```

## Caminos de Navegación

| Objetivo | Camino |
|----------|--------|
| Entender el proyecto | [[nodes/architecture]] |
| Trabajar con datos | [[nodes/data-layer]] → [[nodes/api-routes]] |
| Agregar feature | [[nodes/architecture]] → [[nodes/data-layer]] → skill apropiado |
| Debuggear | Identificar capa → nodo correspondiente |

## Dependencias Circulares Evitadas

```
NO hacer:
  data-layer → architecture → data-layer  ❌

SÍ hacer:
  data-layer → api-routes → database     ✓
  architecture → data-layer               ✓
```

## Nodos Sin Dependencias (Roots)

- [[nodes/architecture]] - Root arquitectónico
- [[index]] - Entry point del mapa

## Nodos Hoja (Leaves)

- [[nodes/database]] - No tiene nodos hijos (tierra)
- [[../better-auth/MIGRATION-SUPABASE-BETTER-AUTH]] - Decisión cerrada

## Navegación

- [[index|Volver al mapa]]
