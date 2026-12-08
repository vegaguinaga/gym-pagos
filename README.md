# Pagos del Gym

App PWA para que el encargado del gym reemplace el cuaderno de pagos: socios, pagos (semana, quincena o mes),
vencimientos calculados (editables), quién está vencido / vence pronto / al día, búsqueda por nombre e historial.

## Dónde están los datos
Solo en el teléfono (IndexedDB). No hay servidor ni nube. La copia de seguridad (pantalla «Copia») exporta un
archivo `.json` que hay que guardar fuera del teléfono, y se importa en un teléfono nuevo.
El archivo tiene nombres y teléfonos de terceros: **no subas copias ni datos reales a este repo**.

## Comandos
Node vía nvm: `source ~/.nvm/nvm.sh` antes de npm.
- `npm run dev` — servidor local (`npm run dev -- --host` para probar en el celular)
- `npm run build` — build de producción
- `npm test -- --run --reporter=dot` — tests
- `npm run lint` — lint

## Estructura
- `src/domain/` — lógica pura de fechas, vencimientos y copia de seguridad, con tests.
- `src/data/db.ts` — Dexie. Si cambias el esquema, sube la versión y escribe la migración; nunca borres datos.
- `src/*.tsx` — pantallas (inicio, socio, nuevo socio, ingresos, copia).

## Publicación
Cada push a `main` corre los tests y publica en GitHub Pages: https://vegaguinaga.github.io/gym-pagos/
El repo es público: solo contiene código. Los datos de los socios viven en el teléfono, nunca aquí.
