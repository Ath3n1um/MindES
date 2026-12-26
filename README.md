# Entrenamiento Cognitivo

Herramientas de entrenamiento cognitivo en HTML, CSS y JavaScript sin dependencias ni build.

## Estructura

- `index.html`: dashboard con enlaces a las tres herramientas.
- `styles.css`: tema oscuro y componentes compartidos (paleta, panel, estadísticas, botones, tarjetas).
- `n-back.html` / `n-back.js` / `n-back.test.js`: entrenamiento N-back dual adaptativo.
- `posner.html` / `posner.js` / `posner.test.js`: entrenamiento Posner adaptativo.
- `rrt.html` / `rrt.js` / `rrt.test.js`: entrenamiento RRT/SMART y evaluación RAI.

Cada herramienta mantiene su propio CSS específico dentro del HTML y comparte `styles.css`. La lógica de cada herramienta está en su `.js` como IIFE con exportación para Node; la interfaz del navegador vive en la misma IIFE, después del bloque de exportación.

## Uso

Abrir `index.html` en un navegador moderno.

## Tests

```sh
node n-back.test.js
node posner.test.js
node rrt.test.js
```

Cada test imprime `ok` si pasa. No requieren instalar nada.

## Convenciones para cambios

- Interfaz en español; las instrucciones de tareas que lo requieran pueden mostrar los estímulos originales del estudio.
- No añadir dependencias ni paso de compilación sin necesidad.
- Mantener las claves de `localStorage` existentes (`rrt-v1`, `posner-v1`, etc.) para no perder progreso.
- Actualizar `DONE.md` cuando se integren funciones de nuevos estudios.
