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

---

# DONE — Entrenamiento Posner adaptativo (Posner/Aposner)

Construida a partir de los dos artículos de `EstudiosProcesados/Posner/`.

## Archivos revisados e integración

### `Learning and retrieval processes predict fluid intelligence over and above working memory.md` (Wang, Ren & Schweizer, 2017)
- La tarea Posner (Posner & Mitchell, 1967; Posner et al., 1969) presenta pares de estímulos muy sobreaprendidos y pide decidir si son «iguales» o «diferentes» según una regla; el tiempo de reacción se usa como medida de eficiencia de recuperación de la memoria a largo plazo sin confundirla con la codificación.
- El artículo relaciona los procesos de aprendizaje y recuperación con la inteligencia fluida controlando memoria de trabajo mediante modelos de enlaces fijos.
- **Integrado**: tarea de juicio sobre pares con reglas explícitas, registro de precisión y tiempo de reacción medio de los aciertos como medidas dependientes. Los modelos estadísticos, las pruebas de memoria de trabajo y las escalas de inteligencia fluida quedan fuera de alcance.

### `Training and transfer effects of long-term memory retrieval training.md` (Ma, Zhang, Zhao & Zhou, 2020)
- Tarea Posner modificada con 4 niveles:
  - Nivel 1: propiedades físicas (mismo formato: ambos arábigos o ambos chinos).
  - Nivel 2: significado (mismo número: p. ej. 4 y 四).
  - Nivel 3: misma paridad con el mismo formato (solo arábigos o solo chinos).
  - Nivel 4: misma paridad con formatos mixtos (arábigo + chino).
- Materiales: números arábigos `1–9` y números chinos `一–九`. Respuesta **J** si el par cumple la regla y **F** si no.
- Secuencia por ensayo: regla en pantalla → pulsar Espacio → cruz roja de fijación 500 ms → par de números durante la ventana de respuesta → siguiente ensayo inmediatamente.
- Entrenamiento con 32 ensayos por nivel de dificultad: 16 de cada regla (niveles 1 y 2) y mitad conformes a la regla.
- Diez niveles de dificultad controlados por el tiempo de exposición: 1200, 1100, …, 300 ms (pasos de 100 ms).
- Auto-adaptación: `≤ 3` errores → sube al siguiente nivel; `≥ 4` errores → permanece para reentrenar (dos oportunidades de reentrenamiento); si vuelve a fallar tras las dos, baja un nivel. Al día siguiente se empieza desde el último nivel registrado.
- Referencia de 10 oportunidades diarias (~25 min) durante 12 días y registro del nivel final diario.
- Evaluación con los niveles 3 y 4: 16 ensayos de práctica y 32 ensayos principales; el artículo no especifica el tiempo de exposición de evaluación, por lo que se fija en 2500 ms.
- **Integrado** en `posner.js` y `posner.html`: entrenamiento adaptativo (niveles 1–2) con 10 oportunidades diarias configurables (1–20), modo de evaluación (niveles 3–4) con práctica, estadísticas de precisión y TR medio de aciertos, e historial persistente. Las 12 sesiones no se imponen como bloqueo; las tareas de transferencia (Raven, Stroop, Flanker, Go/No-Go, actualización de memoria de trabajo y cambio de tarea) quedan fuera de alcance.
- La variante clásica se inspira en el esquema aPOSNER (formato físico vs. significado, 32 ensayos y adaptación por errores/fallos consecutivos), pero usa los materiales de los estudios (arábigos y chinos), no palabras en inglés ni números romanos.

## Funciones añadidas

- `generateBlock(levels, perLevel, rng)`: genera ensayos balanceados por regla (mitad `J`, mitad `F`), con la restricción de formato de cada nivel y evitando pares repetidos dentro del bloque.
- `scoreTrials(trials, responses)`: calcula ensayos, aciertos, incorrectos, omisiones, errores, precisión y TR medio de los aciertos.
- `nextDifficulty(level, fails, errors)`: aplica la regla de Ma et al. (2020) con 10 niveles de exposición, dos reintentos y descenso al tercer fallo consecutivo (mínimo nivel 1).
- Interfaz web en español (`posner.html`): entrada con Espacio, respuestas con J/F o botones en pantalla, cronómetros de fijación y exposición, modo entrenamiento/evaluación y resumen por bloque.
- Persistencia en `localStorage` (`posner-v1`): nivel actual, día, oportunidades y fallos acumulados, sesiones diarias completadas y evaluaciones.
- Auto-chequeo de lógica en `posner.test.js` (`node posner.test.js`).

## Uso

Abrir `posner.html` en un navegador moderno. Para verificar la lógica: `node posner.test.js`.
