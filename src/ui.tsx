// Piezas de interfaz compartidas.
import type { ReactNode } from 'react'
import type { Estado } from './domain/fechas'

/** '2026-12-08' → "mar, 8 dic 2026" (al mediodía local para que no se corra el día) */
export const fechaCorta = (texto: string) =>
  new Date(`${texto}T12:00`).toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

/** Colores de cada estado: texto, fondo suave y barra. */
export const TONO: Record<Estado, { texto: string; suave: string; barra: string }> = {
  vencido: { texto: 'text-vencido', suave: 'bg-vencido-suave', barra: 'bg-vencido' },
  pronto: { texto: 'text-pronto', suave: 'bg-pronto-suave', barra: 'bg-pronto' },
  al_dia: { texto: 'text-aldia', suave: 'bg-aldia-suave', barra: 'bg-aldia' },
  sin_pagos: { texto: 'text-tenue', suave: 'bg-fondo', barra: 'bg-linea' },
}

/** Cifra grande de días con su explicación debajo: "30 / días de atraso", "Hoy / vence". */
export function Dias({ dias, grande = false }: { dias: number; grande?: boolean }) {
  const cifra = dias === 0 ? 'Hoy' : String(Math.abs(dias))
  const texto = dias === 0 ? 'vence' : dias < 0 ? (dias === -1 ? 'día de atraso' : 'días de atraso') : dias === 1 ? 'día restante' : 'días restantes'
  return (
    <span className="flex flex-col items-end">
      <span className={`marcador ${grande ? 'text-6xl' : 'text-3xl'}`}>{cifra}</span>
      <span className={`${grande ? 'text-sm' : 'text-xs'} font-medium opacity-80`}>{texto}</span>
    </span>
  )
}

/** Encabezado de las pantallas secundarias con botón para volver al inicio. */
export function Cabecera({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <header className="flex items-center gap-3">
      <a href="#/" className="boton-secundario" aria-label="Volver al inicio">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </a>
      <h1 className="marcador min-w-0 flex-1 truncate text-3xl">{titulo}</h1>
      {children}
    </header>
  )
}
