# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Personas hispanohablantes (y, por el selector de idioma, también portuguesas e inglesas) que entrenan en casa por su cuenta con tareas de memoria de trabajo, recuperación, razonamiento relacional y control cognitivo. [Inferido del repositorio y del encargo; no confirmado con el usuario.]

## Product Purpose

Reunir en un único sitio estático cuatro herramientas de entrenamiento cognitivo inspiradas en protocolos de investigación, con sesiones guiadas paso a paso y progreso guardado en el propio navegador. El éxito consiste en que la persona pueda empezar una tarea en pocos segundos, entender qué se le pide mientras entrena y volver otro día sin perder su avance.

## Positioning

Las tareas reproducen reglas concretas de estudios publicados (N-back dual, Posner adaptativo, RRT/SMART y aPASAT), sin cuentas, servidor, instalación ni dependencias: todo el entrenamiento y las estadísticas viven en el navegador.

## Operating Context

- Sitio estático publicado en GitHub Pages o abierto localmente; no hay paso de compilación ni dependencias externas de ejecución.
- El progreso se guarda en `localStorage` con claves estables (`nback-v1`, `posner-v1`, `rrt-v1`, `cct-v1`, `lang`).
- La interfaz principal está en español, con portugués e inglés mediante el botón de idioma.
- Las sesiones pueden ser breves o de varios minutos; algunas tareas usan voz sintetizada, teclado y botones en pantalla.
- Los materiales de estudio y las decisiones de implementación están documentados en `DONE.md` y en `EstudiosProcesados/`.

## Capabilities and Constraints

- Cuatro herramientas: N-back dual, Posner adaptativo, RRT/SMART con evaluación RAI y aPASAT con evaluación PASAT de calibración.
- Página de estadísticas por herramienta con tiempo, precisión, nivel, tendencia y gráfico de las últimas sesiones.
- Selector de idioma ES → PT → EN en todas las páginas.
- Pruebas de lógica ejecutables con Node y sin instalación.
- Restricción del encargo: el rediseño debe resultar más simple y minimalista que la interfaz actual.
- [Inferido] El público puede usar el sitio en escritorio o móvil, a menudo con poca luz y durante sesiones de concentración; la interfaz debe favorecer la calma, la legibilidad y la ausencia de distracciones.

## Brand Commitments

- No se han confirmado activos de marca ni un nombre distinto de «Entrenamiento cognitivo».
- Mantener las funciones, el contenido factual, los cuatro modos de entrenamiento, las claves de almacenamiento y los tres idiomas.
- No convertir el entrenamiento en una experiencia lúdica o gamificada con recompensas ajenas a las tareas.
- Dirección visual confirmada por el usuario: el estándar de la categoría («El usual») ejecutado con oficio, sin ironía ni gestos añadidos. Debe sentirse a la altura de Headspace, Calm y Apple Health: sereno, limpio, con jerarquía clara, tarjetas suaves y un acento azul. La forma se simplifica sin alterar el contenido ni la lógica.

## Evidence on Hand

- `index.html` y `stats.html` con el contenido y la navegación actuales.
- `styles.css` y estilos incrustados en las páginas de cada tarea.
- `DONE.md` con la trazabilidad de cada tarea a los estudios de `EstudiosProcesados/`.
- `README.md` con estructura, uso, despliegue y convenciones.
- No hay logotipos, fotografías ni testimonios; no se deben inventar.

## Product Principles

1. Empezar rápido: la acción principal de cada herramienta debe estar clara sin competir con explicaciones largas.
2. Entrenar sin ruido: durante la tarea, solo el estímulo, el progreso y los controles necesarios.
3. Entender sin leer un manual: reglas y opciones se explican en el momento justo y se pueden consultar sin romper el flujo.
4. Progreso visible y honesto: los datos mostrados salen del almacenamiento local real, sin métricas inventadas.
5. Un sistema visual sobrio que se adapte a las cuatro herramientas y al móvil sin depender de imágenes externas.

## Accessibility & Inclusion

- [Inferido] Debe mantenerse el foco visible por teclado, el contraste suficiente para texto y controles, los textos alternativos de botones y tableros, y las zonas táctiles cómodas en móvil.
- [Inferido] Evitar texto solo en inglés cuando la interfaz esté en español o portugués; los estímulos propios de la tarea pueden conservar el idioma del estudio.
