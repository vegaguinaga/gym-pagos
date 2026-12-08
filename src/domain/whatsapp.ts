// Comprobante de pago por WhatsApp: número internacional, texto del mensaje y enlace wa.me. Lógica pura.
// No envía nada solo: abre WhatsApp con el mensaje escrito y el encargado toca Enviar
// (enviar sin tocar exige la API de WhatsApp Business y un servidor).
import { DIAS_AVISO, diasEntre, ETIQUETA_PLAN, type Pago } from './fechas'

/** Gym en Nicaragua: los teléfonos guardados sin «+» se toman como nicaragüenses. */
export const CODIGO_PAIS = '505'
const DIGITOS_LOCALES = 8

/** Teléfono como lo escribió el encargado → solo dígitos con código de país; null si no sirve. */
export function numeroWhatsApp(telefono: string | undefined): string | null {
  if (!telefono) return null
  const t = telefono.trim()
  let d = t.replace(/\D/g, '')
  if (t.startsWith('+')) return d.length >= 8 ? d : null
  if (d.startsWith('00')) d = d.slice(2)
  else if (d.length === DIGITOS_LOCALES) d = CODIGO_PAIS + d
  return d.length >= 10 && d.length <= 15 ? d : null
}

/** '2026-12-08' → "martes, 8 de diciembre de 2026" */
const fechaLarga = (texto: string) =>
  new Date(`${texto}T12:00`).toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export const formatoMonto = (monto: number) => `C$ ${monto.toLocaleString('es-NI', { maximumFractionDigits: 2 })}`

export function mensajePago(nombre: string, pago: Pago): string {
  const lineas = [
    `Hola ${nombre.split(' ')[0]}, registramos tu pago en el gym.`,
    '',
    `Plan: ${ETIQUETA_PLAN[pago.plan]}`,
    `Fecha de pago: ${fechaLarga(pago.fechaPago)}`,
    ...(pago.monto !== undefined ? [`Monto: ${formatoMonto(pago.monto)}`] : []),
    `Vence: ${fechaLarga(pago.vence)}`,
    '',
    '¡Gracias!',
  ]
  return lineas.join('\n')
}

/** Recordatorio para quien vence pronto (0 = hoy, 1 = mañana, 2–3 = en N días) o ya venció (negativo). */
export function mensajeRecordatorio(nombre: string, vence: string, dias: number): string {
  const cuando =
    dias < 0 ? `venció ${dias === -1 ? 'ayer' : `hace ${-dias} días`}` : `vence ${dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : `en ${dias} días`}`
  return [
    `Hola ${nombre.split(' ')[0]}, te recordamos que tu plan del gym ${cuando}, el ${fechaLarga(vence)}.`,
    '',
    'Puedes renovarlo en recepción. ¡Te esperamos!',
  ].join('\n')
}

/** ¿Ya se le recordó en este periodo de aviso? (dentro de los últimos días de aviso) */
export const yaRecordado = (recordado: string | undefined, fechaHoy: string) =>
  recordado !== undefined && diasEntre(recordado, fechaHoy) <= DIAS_AVISO

export const enlaceWhatsApp = (numero: string, texto: string) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
