---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: ["stats.html","n-back/n-back.html","posner/posner.html","rrt/rrt.html","cct/cct.html","styles.css"]
---

# Surface brief — Dashboard y herramientas

- **Scope:** `index.html` (superficie principal), `stats.html`, `n-back/n-back.html`, `posner/posner.html`, `rrt/rrt.html`, `cct/cct.html`, `styles.css` y estilos incrustados de cada página.
- **Mode:** Operate.
- **Audience:** personas adultas que entrenan en casa, en escritorio o móvil, buscando concentración y calma.
- **Job:** elegir una herramienta y empezar en segundos; configurar sin ruido; entrenar con solo lo necesario; revisar el progreso cuando se quiera.
- **Proof:** las cuatro herramientas existentes, datos reales de `localStorage`, tres idiomas y pruebas de lógica actuales.
- **Constraints:** sin dependencias ni build nuevos; conservar textos factuales, IDs, comportamiento de `lang.js`/`stats.js`/JS de tareas y claves de almacenamiento. Nada lúdico ni llamativo. La referencia de acabado es Headspace, Calm y Apple Health.
- **Open decisions:** ninguna; el usuario eligió el estándar de la categoría y respondió las preguntas de producto.

## Direction contract

- **THESIS:** Un panel limpio y sereno que pone cuatro herramientas al alcance inmediato, sin ruido visual ni gestos lúdicos; rechaza el dashboard oscuro con tarjetas apretadas y el minimalismo vacío sin jerarquía.
- **OWN-WORLD:** Blanco `#FFFFFF`, tinta `#111827`, gris `#6B7280`, un acento azul `#2563EB` y superficies suaves `#F8FAFF`; tarjetas de radio 16, hairline `#E5E7EB`, sombra baja; Geist para interfaz y cifras tabulares.
- **STORY:** La persona entiende en un vistazo qué puede entrenar, elige una tarjeta y pulsa Entrenar; vuelve a Estadísticas cuando quiere revisar su progreso. En cada herramienta, configuración clara, acción principal única y, durante la tarea, solo estímulo, progreso y controles.
- **FIRST VIEWPORT:** A 1440×900, cabecera centrada con título de 38–40 px y subtítulo de una línea, enlace suave «Ver estadísticas» arriba a la derecha; cuatro tarjetas blancas en rejilla 2×2 con nombre, descripción, meta de progreso secundaria y botón azul «Entrenar». En móvil, una columna y el acceso a estadísticas visible sin flotar sobre el contenido.
- **FORM:** Canon (el estándar de la categoría, elegido por el usuario), seed: a207bbc07bd734b2.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
