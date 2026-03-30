---
name: knowledge-sync
description: >
  Mantiene el knowledge graph actualizado cuando se trabaja en arquitectura, 
  librerías, dominio o patrones de UI. Sincroniza con Engram para que las 
  decisiones guardadas en memoria persistente se reflejen en la documentación.
  Trigger: Cuando se crea/modifica arquitectura, se agrega librería, se define 
  regla de dominio, o se implementan patrones de UI/API. También cuando se 
  guardan observaciones significativas en Engram.
license: Apache-2.0
metadata:
  author: gentle-ai
  version: "1.0"
---

## Cuándo Usar Esta Skill

Usar esta skill cuando se trabaja en:

- **Arquitectura**: Refactors, cambios de patrón, nueva estructura
- **Librerías**: Se integra nueva dependencia o se cambia forma de uso
- **Dominio**: Reglas de negocio, conceptos nuevos, cambios en entidades
- **UI/API**: Patrones de consumo, componentes nuevos, estructura de páginas

También se activa cuando se guardan observaciones en Engram que deberían reflejarse en docs.

## Principio Fundamental

> "Una decisión sin documentación es una decisión perdida."

Cuando tomes una decisión técnica significativa:
1. **Guardá en Engram** (`mem_save`) para persistencia cross-session
2. **Actualizá el knowledge graph** para mantener docs actualizadas

## Conexión Engram ↔ Knowledge Graph

```
┌─────────────────────────────────────────────────────────────────┐
│                         ENGRAM                                   │
│   (Memoria persistente, cross-session)                         │
│                                                                  │
│   mem_save(topic_key: "architecture/data-layer")               │
│   → type: architecture | decision | bugfix | pattern          │
│   → content: What, Why, Where, Learned                        │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ sync
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      KNOWLEDGE GRAPH                             │
│   (Docs navegables, humano + agente)                           │
│                                                                  │
│   docs/graph/nodes/data-layer.md                               │
│   .agents/skills/data-layer/SKILL.md                           │
└─────────────────────────────────────────────────────────────────┘
```

## Mapeo Engram → Nodos

| type de observación | Se refleja en | Por qué |
|--------------------|---------------|---------|
| `architecture` | `docs/graph/nodes/architecture.md` | Decisiones de estructura |
| `decision` | `docs/graph/nodes/{domain}.md` | Decisiones de negocio |
| `bugfix` | `docs/graph/edges/relationships.md` | Puede generar nueva regla |
| `pattern` | skill correspondiente en `.agents/skills/` | Patrones técnicos |
| `discovery` | `docs/graph/nodes/` según contexto | Hallazgos técnicos |

## Protocolo de Sincronización

### Paso 1: Guardar en Engram

```typescript
engram_mem_save({
  title: "Refactored data layer architecture",
  type: "architecture",
  content: `
    **What**: Refactor architecture to clean pattern
    **Why**: Eliminar antipattern isServer()
    **Where**: lib/asados-store.ts, lib/*-repository.ts
    **Learned**: Repository debe recibir client como parámetro
  `,
  topic_key: "architecture/data-layer"
})
```

### Paso 2: Determinar Nodo Destino

```
┌────────────────────────────────────────────────────┐
│  type: "architecture"                               │
│    → ¿Afecta estructura general?                  │
│      Sí → docs/graph/nodes/architecture.md         │
│      No → docs/graph/nodes/data-layer.md           │
├────────────────────────────────────────────────────┤
│  type: "decision"                                  │
│    → ¿Es regla de dominio?                        │
│      Sí → docs/graph/domain/{entity}.md           │
│      No → docs/graph/nodes/ según contexto        │
├────────────────────────────────────────────────────┤
│  type: "pattern"                                   │
│    → ¿Es patrón técnico reutilizable?              │
│      Sí → .agents/skills/{area}/SKILL.md         │
│      No → docs/graph/nodes/ según contexto        │
└────────────────────────────────────────────────────┘
```

### Paso 3: Actualizar Nodo

Usar template correspondiente de `assets/`:

```markdown
<!-- assets/template-node.md -->
# {Nombre del Patrón}

## Resumen
{Del contenido de Engram}

## Contexto
{Del campo "Why" de la observación}

## Ejemplo de Código
{Del campo "Where" + código real}

## Historial
| Fecha | Cambio | Razón |
|-------|--------|-------|
| {date} | {title} | {Why} |
```

### Paso 4: Actualizar Referencias

- `docs/graph/index.md` → incluir nuevo nodo en lista
- `docs/graph/edges/relationships.md` → agregar arista si hay nueva relación
- `.agents/skills/{area}/SKILL.md` → actualizar si cambió patrón

## Template de Observación para Engram

Para mantener consistencia, usar este formato en `content`:

```markdown
**What**: {Descripción corta de qué se hizo}

**Why**: {Razón/motivación. Ej: "para eliminar antipattern", "bug que causaba X"}

**Where**: {Archivos afectados. Ej: "lib/asados-store.ts, app/api/asados/"}

**Learned**: {Gotchas, edge cases, decisiones no obvias. Omitir si none.}

**Affects**: {Nodo del grafo que debería actualizarse. Ej: "data-layer", "architecture"}
```

## Áreas del Knowledge Graph

```
docs/graph/
├── nodes/
│   ├── architecture.md     ← Patrones arquitectónicos
│   ├── data-layer.md       ← Repository, Store, API Routes
│   ├── supabase-pattern.md ← Cómo usamos Supabase
│   ├── component-pattern.md← Server vs Client components
│   ├── api-routes.md       ← Endpoints REST
│   └── database.md         ← Schema y relaciones
│
├── domain/
│   ├── asado.md            ← Entidad central
│   ├── divisora.md         ← Reglas de división
│   └── contactos.md        ← Gestión de contactos
│
edges/
└── relationships.md        ← Conexiones entre nodos
```

## Checklist de Sincronización

Después de guardar en Engram, verificar:

- [ ] `topic_key` mapea a nodo existente o nuevo
- [ ] Nodo en `docs/graph/` actualizado con información de la observación
- [ ] Referencias cruzadas en `edges/relationships.md` actualizadas
- [ ] `docs/graph/index.md` incluye el nodo si es nuevo
- [ ] Skill en `.agents/skills/` actualizado si hay nuevo patrón técnico

## Anti-Patrones

❌ **No hacer:**
- Documentar DESPUÉS de implementar (se olvida o se hace mal)
- Duplicar información entre skills y docs
- Guardar en Engram sin `topic_key` (difícil de找回)
- Mezclar tipos de observación (`architecture` vs `pattern`)

✅ **Sí hacer:**
- Guardar en Engram Y actualizar docs juntos
- Usar `topic_key` consistente para evoluciones del mismo tema
- Skills para patrones técnicos, docs para contexto narrativo
- Verificar sync después de cada sesión importante

## Recursos

- **Templates**: Ver [assets/](assets/) para plantillas de nodos
- **Mapa del grafo**: Ver [docs/graph/index.md](docs/graph/index.md)
- **Engram Protocol**: Ver [[engram-protocol]] en AGENTS.md
