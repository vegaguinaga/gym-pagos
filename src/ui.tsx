// Piezas de interfaz compartidas.
import type { ReactNode } from 'react'

/** '2026-12-08' → "mar, 8 dic 2026" (al mediodía local para que no se corra el día) */
export const fechaCorta = (texto: string) =>
  new Date(`${texto}T12:00`).toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

/** Encabezado de las pantallas secundarias con botón para volver al inicio. */
export function Cabecera({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <header className="flex items-center gap-2">
      <a href="#/" className="boton-secundario" aria-label="Volver al inicio">←</a>
      <h1 className="min-w-0 flex-1 truncate text-xl font-bold">{titulo}</h1>
      {children}
    </header>
  )
}
