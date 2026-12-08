// Piezas de interfaz compartidas.
import type { ReactNode } from 'react'
import { marcarRecordado } from './data/db'
import { hoy, type Estado, type Socio } from './domain/fechas'
import { enlaceWhatsApp, mensajeRecordatorio, numeroWhatsApp, yaRecordado } from './domain/whatsapp'

export function IconoWhatsApp({ className = 'size-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 001.7-1.2 2.2 2.2 0 00.2-1.2c-.1-.1-.3-.2-.5-.3z" />
    </svg>
  )
}

/**
 * Recordatorio de vencimiento por WhatsApp: abre el chat con el mensaje listo y anota la fecha,
 * para que la lista muestre a quién ya se le avisó. Sin teléfono válido no se muestra.
 * `compacto` = solo el ícono (filas del inicio).
 */
export function BotonRecordatorio({ socio, vence, dias, compacto = false }: { socio: Socio; vence: string; dias: number; compacto?: boolean }) {
  const numero = numeroWhatsApp(socio.telefono)
  if (!numero) return null
  const fechaHoy = hoy()
  const hecho = yaRecordado(socio.recordado, fechaHoy)
  const enlace = enlaceWhatsApp(numero, mensajeRecordatorio(socio.nombre, vence, dias))
  const texto = hecho ? `Recordado ${socio.recordado === fechaHoy ? 'hoy' : `el ${fechaCorta(socio.recordado!)}`}. Enviar otra vez` : 'Enviar recordatorio por WhatsApp'
  return (
    <a
      href={enlace}
      target="_blank"
      rel="noopener"
      onClick={() => marcarRecordado(socio.id!, fechaHoy)}
      aria-label={compacto ? `${texto} a ${socio.nombre}` : undefined}
      className={`boton-secundario gap-2 ${hecho ? 'text-tenue' : 'border-aldia text-aldia'} ${compacto ? 'size-12 shrink-0 px-0' : ''}`}
    >
      <IconoWhatsApp />
      {!compacto && texto}
    </a>
  )
}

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
