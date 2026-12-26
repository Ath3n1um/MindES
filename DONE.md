# DONE — Herramienta de entrenamiento N-back

Construida a partir de los cuatro artículos de `EstudiosProcesados/N-Back/`.

## Archivos revisados e integración

### `Improving fluid intelligence with training on working memory.md` (Jaeggi et al., 2008)
- Tarea dual n-back: cuadrados en 8 posiciones + consonantes simultáneas por audio.
- Ensayo de 3 s: estímulo 500 ms + intervalo de 2.500 ms.
- Teclas **A** (coincidencia visoespacial) y **L** (coincidencia auditiva).
- Objetivos por bloque: 6 visuales y 6 auditivos, 4 de cada uno solo en una modalidad y 2 simultáneos en ambas.
- Adaptación tras cada bloque: `< 3` errores en ambas modalidades → N+1; `> 5` errores → N−1; si no, N igual.
- Bloques de `20 + N` ensayos y sesiones de 20 bloques (~25 min).
- **Integrado** en `n-back.js` y `n-back.html`.

### `Improving fluid intelligence with training on working memory; a meta analysis.md` (Au et al., 2015)
- El efecto de transferencia depende de la dosis de entrenamiento (sesiones/minutos) y de la adaptación continua de N.
- Describe la tarea n-back adaptativa como entrenamiento de almacenamiento y actualización en memoria de trabajo.
- **Integrado**: registro persistente de sesiones, bloques, minutos acumulados y mejor N alcanzado (`localStorage`), y nivel adaptativo continuo entre bloques y sesiones.

### `The Influence of Dual N-back Training on Fluid Intelligence, Working Memory, and Short-Term Memory in Teenagers.md` (Tayeri et al., 2016)
- Cuadrado azul en 8 posiciones, estímulo 500 ms, intervalo 2.500 ms, teclas A/L.
- Regla adaptativa por precisión: `> 90 %` → N+1; `< 70 %` → N−1; si no, N igual.
- Referencia a sesiones de 12 × 45 min y práctica distribuida; el artículo evalúa con pruebas de transferencia (Wechsler, RAPM) que no son parte de la tarea de entrenamiento.
- **Integrado**: segunda regla adaptativa seleccionable (`accuracy`) y configuración de bloques por sesión/duración del estímulo. Las pruebas de evaluación psicológica (RAPM, subtest de Wechsler) quedan fuera de alcance.

### `A Potential Spatial Working Memory Training Task to improve both episodic memory and fluid intelligence.md` (Rudebeck et al., 2012)
- Tarea dual espacial con 8 localizaciones y detección de repeticiones de posición y de estímulo.
- Adaptación por errores: `< 3` errores en ambas modalidades → N+1; `> 5` errores → N−1 (mínimo 1-back).
- Bloque de 30 ensayos con 6 objetivos de escena, 6 de localización y 2 en ambos; sesiones de 12 bloques.
- Énfasis en registro de rendimiento por sesión (archivo de log) para medir ganancia y dosis.
- **Integrado**: composición de objetivos (4 solo visuales, 4 solo auditivos, 2 dobles), mínimo N=1, estadísticas por bloque/sesión y registro histórico persistente. La variante de fotografías de escenas y las pruebas de memoria episódica/BOMAT no se implementan; el estímulo visual usa las 8 posiciones descritas en los demás estudios.

## Funciones añadidas

- `generateBlock(n, rng, trials)`: genera un bloque dual n-back con 8 posiciones y 8 letras, garantizando los objetivos y evitando coincidencias accidentales.
- `scoreBlock(block, responses)`: calcula aciertos, omisiones, falsas alarmas, rechazos correctos, errores y precisión por modalidad y totales.
- `nextLevel(n, stats, rule)`: adaptación de N por regla de errores o de precisión, con mínimo 1.
- Interfaz web en español (`n-back.html`): tablero de 8 posiciones, estímulo auditivo por síntesis de voz, controles con teclado A/L y botones en pantalla.
- Resumen tras cada bloque con estadísticas, siguiente nivel y opción de continuar o terminar la sesión.
- Persistencia en `localStorage` del nivel actual, sesiones, minutos y mejor N.
- Auto-chequeo de lógica en `n-back.test.js` (`node n-back.test.js`).

## Uso

Abrir `n-back.html` en un navegador moderno. Para verificar la lógica: `node n-back.test.js`.
