// Copia de seguridad: todos los socios y pagos en un archivo JSON. Lógica pura.
import { esFecha, PLANES, type Pago, type Socio } from './fechas'

/** Versión del formato. Si cambia, `validarRespaldo` debe seguir aceptando las anteriores. */
export const VERSION_RESPALDO = 1

export interface Respaldo {
  app: 'gym-pagos'
  version: number
  creado: string
  socios: Socio[]
  pagos: Pago[]
}

export type ResultadoValidacion = { ok: true; respaldo: Respaldo } | { ok: false; error: string }

export function crearRespaldo(socios: Socio[], pagos: Pago[], ahora = new Date()): Respaldo {
  return { app: 'gym-pagos', version: VERSION_RESPALDO, creado: ahora.toISOString(), socios, pagos }
}

/** Ej. pagos-gym-2026-12-08.json */
export const nombreArchivo = (fecha: string) => `pagos-gym-${fecha}.json`

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const esId = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0
const esTexto = (v: unknown): v is string => typeof v === 'string'

const esSocio = (v: unknown) =>
  esObjeto(v) && esId(v.id) && esTexto(v.nombre) && v.nombre.trim() !== '' && (v.telefono === undefined || esTexto(v.telefono)) &&
  (v.recordado === undefined || (esTexto(v.recordado) && esFecha(v.recordado)))
const esPago = (v: unknown) =>
  esObjeto(v) && esId(v.id) && esId(v.socioId) && esTexto(v.fechaPago) && esFecha(v.fechaPago) &&
  esTexto(v.vence) && esFecha(v.vence) && (PLANES as readonly unknown[]).includes(v.plan) &&
  (v.monto === undefined || (typeof v.monto === 'number' && Number.isFinite(v.monto)))

/** Comprueba que un JSON ya parseado sea una copia válida de esta app. */
export function validarRespaldo(json: unknown): ResultadoValidacion {
  if (!esObjeto(json) || json.app !== 'gym-pagos') return { ok: false, error: 'El archivo no es una copia de Pagos del Gym.' }
  if (typeof json.version !== 'number' || json.version > VERSION_RESPALDO)
    return { ok: false, error: 'La copia es de una versión más nueva de la app. Actualízala e inténtalo otra vez.' }
  if (!Array.isArray(json.socios) || !Array.isArray(json.pagos)) return { ok: false, error: 'Al archivo le faltan datos.' }
  const malSocio = json.socios.findIndex((s) => !esSocio(s))
  if (malSocio >= 0) return { ok: false, error: `Hay un socio dañado (n.º ${malSocio + 1}).` }
  const malPago = json.pagos.findIndex((p) => !esPago(p))
  if (malPago >= 0) return { ok: false, error: `Hay un pago dañado (n.º ${malPago + 1}).` }
  const ids = new Set((json.socios as Socio[]).map((s) => s.id))
  if (ids.size !== json.socios.length) return { ok: false, error: 'Hay socios repetidos en el archivo.' }
  if ((json.pagos as Pago[]).some((p) => !ids.has(p.socioId))) return { ok: false, error: 'Hay pagos de un socio que no está en el archivo.' }
  return { ok: true, respaldo: json as unknown as Respaldo }
}
