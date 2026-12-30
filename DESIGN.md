---
name: Entrenamiento Cognitivo
description: Herramientas de entrenamiento cognitivo con una interfaz clara, serena y directa.
colors:
  primary: "#2563eb"
  primary-hover: "#1d4ed8"
  ink: "#111827"
  muted: "#6b7280"
  background: "#ffffff"
  surface: "#f8faff"
  surface-strong: "#eff6ff"
  border: "#e5e7eb"
  border-strong: "#cbd5e1"
  success: "#166534"
  success-bg: "#dcfce7"
  success-border: "#bbf7d0"
  danger: "#b91c1c"
  danger-bg: "#fee2e2"
  danger-border: "#fecaca"
typography:
  display:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "clamp(2rem, 4vw, 2.375rem)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  label:
    fontFamily: "Geist, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "0.9rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
rounded:
  sm: "10px"
  md: "12px"
  lg: "16px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "18px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.background}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: "44px"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.background}"
    rounded: "{rounded.sm}"
  button-ghost:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: "44px"
    padding: "10px 16px"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    height: "44px"
    padding: "10px 12px"
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "24px"
  panel:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "24px"
---

# Design System: Entrenamiento Cognitivo

## Overview
**Creative North Star: "El escritorio sereno"**

La interfaz es un escritorio de trabajo limpio: el usuario llega, elige una herramienta y empieza. El blanco es el material dominante, la tinta oscura define la jerarquía y un único azul señala lo accionable. El acabado toma como referencia la calma de Headspace y Calm y la claridad de datos de Apple Health, sin ironía ni motivos decorativos ajenos a la tarea.

La densidad es baja a propósito. Cada pantalla tiene una acción principal evidente, agrupaciones cortas y separación generosa. Las explicaciones largas se pliegan en lugar de recortarse; los datos de progreso acompañan sin competir con el botón de entrenar. En las tareas, el tablero o estímulo ocupa el centro y el resto del cromo se retira durante el entrenamiento.

Rechazos confirmados: tema oscuro, degradados decorativos, glassmorphism, sombras duras, tarjetas anidadas con sombra y elementos lúdicos o llamativos.

**Key Characteristics:**
- Blanco dominante con tinta `#111827` y gris `#6b7280`.
- Un solo acento azul `#2563eb` reservado para acciones, foco y el dato activo.
- Tarjetas y paneles con borde hairline, radio amplio y sombra muy baja.
- Tipografía Geist con jerarquía por tamaño y peso, no por color ni cajas.
- Movimiento mínimo: solo transiciones breves de borde, fondo y sombra.

## Colors
Paleta clara y funcional: neutros limpios, un acento azul y pares de estado con contraste suficiente.

### Primary
- **Accent Blue** (#2563eb): botón primario, CTA de tarjeta, foco, barra activa y cifras clave.
- **Accent Blue Hover** (#1d4ed8): estado hover del botón primario y del CTA de tarjeta.
- **Soft Blue** (#f8faff): superficie de celdas, métricas, escenarios de tarea y fondos de hover.
- **Strong Soft Blue** (#eff6ff): hover de enlaces suaves y realce de superficies azules.

### Neutral
- **Ink** (#111827): texto principal, cifras y estímulos de tarea.
- **Muted** (#6b7280): texto secundario, etiquetas y metadatos de progreso.
- **Paper** (#ffffff): fondo de página, tarjetas, paneles y controles.
- **Hairline** (#e5e7eb): bordes de tarjetas, paneles, inputs y separadores.
- **Hairline Strong** (#cbd5e1): borde en hover de controles y tarjetas.

### Success / Danger
- **Success Green** (#166534) sobre **Success Wash** (#dcfce7) con borde **Success Edge** (#bbf7d0): feedback correcto y botón de afirmación.
- **Danger Red** (#b91c1c) sobre **Danger Wash** (#fee2e2) con borde **Danger Edge** (#fecaca): feedback incorrecto, errores y botón de negación.

## Typography
**Display / Body / Label Fonts:** Geist (Google Fonts, pesos 400, 500, 600 y 700) con fallback a `system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans SC", sans-serif`. La fuente es neutra y legible; las cifras usan `font-variant-numeric: tabular-nums` en estadísticas, temporizador y progreso.

### Hierarchy
- **Display**: peso 700, `clamp(2rem, 4vw, 2.375rem)`, línea 1.1, tracking -0.025em. Título único del dashboard; en páginas de tarea baja a `clamp(1.6rem, 3vw, 1.85rem)`.
- **Title**: peso 700, 1.3125rem, línea 1.2. Títulos de tarjeta y encabezados de panel.
- **Body**: peso 400, 1rem, línea 1.55. Texto general y descripciones de tarjeta (15.5px, línea 1.5).
- **Label**: peso 400–600, 0.78–0.9rem. Etiquetas de campo, métricas y metadatos; los títulos de sección usan 600+ en lugar de mayúsculas con tracking.

## Layout
Contenedor centrado: `min(720px, 100%)` en tareas y estadísticas, `min(1060px, 100%)` en el dashboard. `body` con padding `40px 20px 64px` en escritorio y `28px 16px 48px` en móvil.

- Dashboard: cabecera centrada con acciones arriba a la derecha en escritorio; rejilla de tarjetas de 2 columnas que pasa a 1 columna por debajo de 720px; línea de estadísticas debajo de la rejilla.
- Formularios de tarea: campos en 2 columnas (`1fr 1fr`, gap 14px) que pasan a 1 columna por debajo de 560px.
- Estadísticas: herramientas apiladas en paneles; métricas en rejilla de 3 columnas que pasa a 2 por debajo de 520px; franja de estadísticas de tarea en 4 columnas que pasa a 2 en móvil.
- Ritmo de espaciado: 8, 12, 18, 24 y 40px; separación generosa entre bloques y grupos internos compactos.

## Elevation & Depth
Superficies planas con una sombra ambiental muy baja para tarjetas y paneles. Los estados usan color y borde; las métricas y escenarios se apoyan solo en el cambio de superficie.

**Shadow Vocabulary**
- `ambient-low` (`0 6px 18px rgba(17, 24, 39, .05)`): tarjetas del dashboard y paneles de tarea/estadísticas.
- `card-hover` (`0 8px 24px rgba(17, 24, 39, .07)`): tarjeta al pasar el cursor.
- `stimulus-glow` (`0 6px 18px rgba(37, 99, 235, .22)`): estímulo activo del N-back, única sombra coloreada permitida.

## Shapes
Radios suaves y consistentes: 16px en tarjetas y paneles, 12px en métricas y escenarios, 10px en botones, inputs y controles. Bordes hairline de 1px en todo lo interactivo y en las superficies. Sin recortes decorativos ni formas orgánicas.

## Components
- **Botones**: primario azul sólido (`#2563eb`) con texto blanco, 44px de alto mínimo, radio 10px, ancho completo en formularios; hover `#1d4ed8`. Secundario/ghost blanco con borde hairline y hover `#f8faff`. Deshabilitado con opacidad .5 y cursor `not-allowed`. Foco visible con contorno azul de 2px y offset 2px.
- **Tarjetas**: blancas, borde hairline, radio 16px, sombra ambiente, padding 24px, altura mínima 205px. Contienen título, descripción, pie con metadato de progreso opcional y CTA azul alineado a la derecha. Hover refuerza borde y sombra y oscurece el CTA.
- **Inputs y selects**: blancos, borde hairline, radio 10px, alto mínimo 44px, ancho completo. Foco con borde azul y halo `0 0 0 3px rgba(37, 99, 235, .15)`.
- **Paneles y métricas**: panel blanco con borde y sombra ambiente; métricas como celdas planas `#f8faff` con borde, radio 12px y sin sombra.
- **Guía plegable**: `<details>` con separadores hairline, resumen en peso 600 y contenido de texto plano; cerrada por defecto en las tareas.
- **Teclas de respuesta**: botones blancos con borde; estado pulsado en azul con texto blanco. YES/NO usan fondos de éxito/peligro suaves con texto oscuro legible.
- **Estadísticas**: barras azul medio `#3b82f6` con la última barra en azul acento `#2563eb`; tendencias en verde y rojo de estado.
- **Navegación**: enlace "← Inicio" discreto y enlace "Estadísticas" como botón suave azul; botón de idioma compacto con borde hairline.

## Do's and Don'ts
### Do:
- **Do** usar `#2563eb` solo para acciones, foco y el dato activo; el resto de la interfaz se resuelve con neutros.
- **Do** mantener objetivos táctiles de al menos 44px y foco visible con contorno azul de 2px.
- **Do** conservar el contenido completo plegando explicaciones en `<details>` en lugar de eliminarlas.
- **Do** usar Geist con jerarquía por peso y tamaño, y `tabular-nums` en cifras.
- **Do** respetar `prefers-reduced-motion` desactivando transiciones y animaciones.

### Don't:
- **Don't** usar tema oscuro, degradados decorativos, glassmorphism ni sombras duras.
- **Don't** anidar tarjetas con sombra dentro de paneles; usar celdas planas sobre `#f8faff`.
- **Don't** añadir elementos lúdicos, emojis decorativos ni ironía visual.
- **Don't** usar grises sobre superficies azules para texto secundario; mantener el contraste mínimo 4.5:1 en cuerpo y 3:1 en texto grande.
- **Don't** mostrar metadatos de progreso vacíos ni inventar datos cuando no hay sesiones guardadas.
