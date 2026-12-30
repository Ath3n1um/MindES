# Entrenamiento Cognitivo

Herramientas de entrenamiento cognitivo en HTML, CSS y JavaScript sin dependencias ni build.

## Estructura

- `index.html`: dashboard con enlaces a las cuatro herramientas, progreso guardado de cada una, estadísticas y botón ES/PT/EN.
- `stats.html` y `stats.js`: dashboard de estadísticas por herramienta (tiempo, precisión, nivel, tendencia y gráfico).
- `lang.js`: traducción de la interfaz a portugués e inglés mediante atributos `data-pt`/`data-en` y `localStorage` (`lang`).
- `styles.css`: tema claro y minimalista y componentes compartidos (paleta, panel, estadísticas, botones, tarjetas).
- `n-back/`: entrenamiento N-back dual adaptativo (`n-back.html`, `n-back.js`, `n-back.test.js`).
- `posner/`: entrenamiento Posner adaptativo (`posner.html`, `posner.js`, `posner.test.js`).
- `rrt/`: entrenamiento RRT/SMART y evaluación RAI (`rrt.html`, `rrt.js`, `rrt.test.js`).
- `cct/`: entrenamiento aPASAT adaptativo y evaluación PASAT de calibración (`cct.html`, `cct.js`, `cct.test.js`).

Cada herramienta mantiene su propio CSS específico dentro del HTML y comparte `styles.css`. La lógica de cada herramienta está en su `.js` como IIFE con exportación para Node; la interfaz del navegador vive en la misma IIFE, después del bloque de exportación.

## Uso

Abrir `index.html` en un navegador moderno.

## GitHub Pages

El sitio es estático y usa rutas relativas, así que se publica directamente desde la raíz de `main`:

1. En GitHub: `Settings` → `Pages`.
2. En `Build and deployment`: `Deploy from a branch`, rama `main`, carpeta `/ (root)`.
3. Guardar. Queda en `https://<usuario>.github.io/<repo>/`.

`.nojekyll` evita el procesamiento de Jekyll.

## Tests

```sh
node n-back/n-back.test.js
node posner/posner.test.js
node rrt/rrt.test.js
node cct/cct.test.js
node lang.test.js
node stats.test.js
```

Cada test imprime `ok` si pasa. No requieren instalar nada.

## Convenciones para cambios

- Interfaz en español, portugués e inglés (botón ES/PT/EN en el dashboard); las instrucciones de tareas que lo requieran pueden mostrar los estímulos originales del estudio.
- No añadir dependencias ni paso de compilación sin necesidad.
- Mantener las claves de `localStorage` existentes (`rrt-v1`, `posner-v1`, etc.) para no perder progreso.
- Actualizar `DONE.md` cuando se integren funciones de nuevos estudios.
