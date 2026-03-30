# {Nombre del Patrón de UI/API}

## Propósito

{Qué problema de UX o consumo resuelve.}

## Estructura

{Componente o endpoint según corresponda}

### Componente
```tsx
// Estructura del componente
```

### Endpoint
```
Método: {GET|POST|PUT|DELETE}
URL: /api/{recurso}
Body: {si aplica}
```

## Props/Parámetros

| Prop/Param | Tipo | Requerido | Descripción |
|------------|------|-----------|-------------|
| {nombre} | {tipo} | {sí/no} | {descripción} |

## Ejemplo de Uso

```tsx
// Componente
<{NombreComponente} />

// API
fetch('/api/recurso')
```

## Estados

| Estado | Comportamiento Visual |
|--------|----------------------|
| Loading | {qué se muestra} |
| Error | {qué se muestra} |
| Empty | {qué se muestra} |
| Success | {qué se muestra} |

## Decisiones Relacionadas

- [[../nodes/component-pattern|Component Pattern]]
- [[../nodes/ui-guidelines|UI Guidelines]]

## Archivos del Proyecto

- `components/{nombre}.tsx`
- `app/{ruta}/page.tsx`
