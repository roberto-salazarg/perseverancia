# Paisaje de Marte cinematográfico — Vite + Three.js

## Context
Primer paso de la simulación de Perseverance (CLAUDE.md): un paisaje marciano "de película" (dunas, rocas, cielo caramelo con polvo, sol de tarde cálido con sombras suaves, Fobos y Deimos), visible en vivo en el navegador de Cursor lo antes posible, más un `npm run check` (Playwright + Chrome del sistema) para autoverificarse.

Nota: la carpeta no está vacía: hay un `index.html` previo (Three.js suelto). Lo muevo a `legacy/index.html` para no perderlo; Vite usa el `index.html` raíz.

## Pasos (en orden, priorizando ver algo rápido)
0. **Guardar este plan como `PLAN.md`** en la raíz del proyecto (copia exacta de este documento), lo primero al aprobarse.
1. **Arranque rápido (<2 min)**
   - `package.json` a mano (type module; scripts `dev`, `build`, `check`), `npm i three vite` y `npm i -D playwright-core` (sin descargar navegadores).
   - `index.html` + `src/main.js` mínimo: terreno con ruido, luz cálida, cielo con color, cámara orbital.
   - `npm run dev` en segundo plano (puerto fijo 5173, `--host` opcional) → avisar URL `http://localhost:5173`.
2. **`scripts/check.mjs`** (`npm run check`)
   - `playwright-core` `chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] })` para que WebGL funcione sin GPU.
   - Abre `http://localhost:5173` (si no responde, arranca Vite programáticamente con `createServer`), espera ~4 s / flag `window.__ready`, guarda `screenshots/check.png` (1280×720), imprime errores de consola + `pageerror`; exit 1 si hay errores.
3. **Mejora del paisaje** (módulos en `src/`)
   - `terrain.js`: plano grande subdividido, dunas con ruido (simplex propio) + crestas tipo ondulación, shader/vertex colors ocre-óxido con variación; normales recalculadas.
   - `rocks.js`: `InstancedMesh` de icosaedros deformados, tamaños variados, apoyados sobre la altura del terreno.
   - `sky.js`: domo con shader: gradiente caramelo/butterscotch, halo del sol (en Marte el halo cercano al sol es azulado al atardecer — toque sutil), neblina de polvo hacia el horizonte; `scene.fog` del mismo tono.
   - `lights.js`: `DirectionalLight` sol bajo y cálido con sombras `PCFSoftShadowMap` (radio suave), `HemisphereLight` ambiente rojizo.
   - `moons.js`: Fobos (más grande, irregular) y Deimos (pequeño) como sprites/mallas lejanas visibles en el cielo del encuadre inicial.
   - Polvo: `Points` flotando con leve animación. `ACESFilmicToneMapping`, sRGB.
   - Cámara inicial baja mirando al sol y lunas; `OrbitControls`.
4. **Ciclo de revisión** (máx. 3 rondas): `npm run check` → mirar `screenshots/check.png` con Read → corregir. Listo cuando 0 errores y la captura muestre dunas, rocas, cielo caramelo con polvo, sol cálido con sombras y las dos lunas.

## Archivos
- `PLAN.md` (este plan)
- `package.json`, `vite.config.js` (puerto 5173, strictPort)
- `index.html`, `src/main.js`, `src/terrain.js`, `src/rocks.js`, `src/sky.js`, `src/moons.js`, `src/dust.js`
- `scripts/check.mjs`, `.gitignore` (node_modules, screenshots, dist)
- `legacy/index.html` (el anterior, movido)

## Verificación
- Servidor vivo en `http://localhost:5173` (lo ves en Cursor con HMR).
- `npm run check` sin errores de consola y captura revisada visualmente.
- `npm run build` compila sin errores.
