// Fechas de pago y vencimientos de los socios. Lógica pura, sin React.
// Las fechas se guardan como texto 'aaaa-mm-dd' (lo mismo que da un <input type="date">):
// sin horas ni zonas horarias, así un vencimiento nunca se corre un día.

export const PLANES = ['semana', 'quincena', 'mes'] as const
export type Plan = (typeof PLANES)[number]
export const ETIQUETA_PLAN: Record<Plan, string> = { semana: 'Semana', quincena: 'Quincena', mes: 'Mes' }

/** Con estos días o menos hasta el vencimiento, el socio aparece en "Vence pronto". */
export const DIAS_AVISO = 3
export const MAX_MONTO = 100_000_000

export interface Socio {
  id?: number
  nombre: string
  telefono?: string
  /** Último recordatorio de vencimiento enviado por WhatsApp ('aaaa-mm-dd'); campo sin índice, no cambia el esquema */
  recordado?: string
}

export interface Pago {
  id?: number
  socioId: number
  fechaPago: string
  plan: Plan
  /** Calculado al registrar, pero editable a mano */
  vence: string
  monto?: number
}

export type Estado = 'vencido' | 'pronto' | 'al_dia' | 'sin_pagos'

const DIA_MS = 86_400_000
const FORMATO = /^(\d{4})-(\d{2})-(\d{2})$/

/** 'aaaa-mm-dd' → milisegundos UTC; null si el texto no es una fecha real (ej. 2026-02-30). */
function aMs(texto: string): number | null {
  const m = FORMATO.exec(texto)
  if (!m) return null
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return new Date(ms).toISOString().slice(0, 10) === texto ? ms : null
}

export const esFecha = (texto: string) => aMs(texto) !== null

/** Fecha de hoy en hora local, como 'aaaa-mm-dd'. */
export function hoy(ahora = new Date()): string {
  const d = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60_000)
  return d.toISOString().slice(0, 10)
}

/**
 * Vencimiento de un pago. Semana = +7 días, quincena = +15 días.
 * Mes = mismo día del mes siguiente; si no existe, el último día de ese mes (31 ene → 28/29 feb).
 */
export function vencimiento(fechaPago: string, plan: Plan): string {
  const ms = aMs(fechaPago)
  if (ms === null) throw new Error(`Fecha inválida: ${fechaPago}`)
  const d = new Date(ms)
  if (plan !== 'mes') d.setUTCDate(d.getUTCDate() + (plan === 'semana' ? 7 : 15))
  else {
    const dia = d.getUTCDate()
    const ultimoDelMesSiguiente = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 2, 0)).getUTCDate()
    d.setUTCDate(1)
    d.setUTCMonth(d.getUTCMonth() + 1)
    d.setUTCDate(Math.min(dia, ultimoDelMesSiguiente))
  }
  return d.toISOString().slice(0, 10)
}

/** Días de `desde` a `hasta` (negativo si `hasta` ya pasó). */
export function diasEntre(desde: string, hasta: string): number {
  return Math.round((aMs(hasta)! - aMs(desde)!) / DIA_MS)
}

export interface EstadoSocio {
  estado: Estado
  /** Vencimiento más lejano entre sus pagos (si pagó por adelantado, cuenta el último) */
  vence?: string
  /** Días hasta `vence`: 0 = vence hoy, negativo = ya venció */
  dias?: number
}

export function estadoSocio(pagos: Pago[], fechaHoy: string): EstadoSocio {
  if (pagos.length === 0) return { estado: 'sin_pagos' }
  const vence = pagos.reduce((max, p) => (p.vence > max ? p.vence : max), pagos[0].vence)
  const dias = diasEntre(fechaHoy, vence)
  return { estado: dias < 0 ? 'vencido' : dias <= DIAS_AVISO ? 'pronto' : 'al_dia', vence, dias }
}

export function textoDias(dias: number): string {
  if (dias === 0) return 'Vence hoy'
  if (dias > 0) return dias === 1 ? 'Vence mañana' : `Vence en ${dias} días`
  return dias === -1 ? 'Venció ayer' : `Venció hace ${-dias} días`
}

/** Compara nombres sin importar mayúsculas ni tildes: "jose" encuentra a "José". */
export const normalizar = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

/**
 * Monto opcional: vacío = sin monto. undefined si no es válido.
 * En Nicaragua la coma separa miles ("1,500" = 1500); una coma con 1–2 decimales se toma como decimal ("25,5").
 */
export function leerMonto(texto: string): number | null | undefined {
  const t = texto.trim().replace(/\s/g, '')
  if (!t) return null
  const miles = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)
  const n = Number(miles ? t.replace(/,/g, '') : t.replace(',', '.'))
  return Number.isFinite(n) && n > 0 && n <= MAX_MONTO ? Math.round(n * 100) / 100 : undefined
}

/** Revisa un pago antes de guardarlo. Devuelve el mensaje de error, o null si está bien. */
export function errorPago(fechaPago: string, vence: string, fechaHoy: string): string | null {
  if (!esFecha(fechaPago)) return 'Elige la fecha del pago.'
  if (fechaPago > fechaHoy) return 'La fecha del pago no puede ser futura.'
  if (!esFecha(vence)) return 'Elige la fecha de vencimiento.'
  if (vence <= fechaPago) return 'El vencimiento debe ser después de la fecha del pago.'
  return null
}
