# Pagos del Gym — guía para Claude

App PWA para que el encargado del gym reemplace el cuaderno de pagos (socios, pagos, vencimientos).
Se trabaja de a poco para presentársela al dueño del gym. Usuario principiante, en español.

## Stack
React + Vite + TypeScript + Tailwind · Dexie (IndexedDB) · vite-plugin-pwa · Vitest · oxlint

## Comandos (cargar `source ~/.nvm/nvm.sh` antes)
- `npm run dev` (`-- --host` para probar en el celular) · `npm run build`
- `npm test -- --run --reporter=dot` · `npm run lint`

## Reglas
- Datos solo en el teléfono; copia de seguridad manual (exportar/importar). Nada de nube sin avisar antes de los riesgos.
- Maneja datos personales de terceros: nunca datos reales ni copias `.json` en el repo.
- La lógica de fechas vive en `src/domain/` y siempre lleva test.
- Si cambias el esquema de Dexie, sube la versión y escribe la migración; nunca borres datos.
- Mobile-first, botones ≥ 44px, funciona offline. Todo en español.
- Commits pequeños en español: `git -c user.name=jovega -c user.email=vegaguinaga@gmail.com commit`.
- `docs/progreso.md` = estado actual; leerlo al empezar y actualizarlo al terminar.
