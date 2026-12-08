// Resumen de ingresos de un mes: suma de los montos de los pagos hechos en ese mes. Lógica pura.
import { PLANES, type Pago, type Plan } from './fechas'

export interface ResumenMes {
  total: number
  /** Pagos del mes (con y sin monto) */
  cantidad: number
  /** Pagos sin monto: no suman al total, se avisan aparte */
  sinMonto: number
  porPlan: Record<Plan, { cantidad: number; total: number }>
  /** Pagos del mes, del más reciente al más antiguo */
  pagos: Pago[]
}

/** `mes` = 'aaaa-mm'. Cuenta por fecha de pago (cuándo entró el dinero), no por vencimiento. */
export function resumenMes(pagos: Pago[], mes: string): ResumenMes {
  const delMes = pagos.filter((p) => p.fechaPago.startsWith(`${mes}-`)).sort((a, b) => b.fechaPago.localeCompare(a.fechaPago))
  const porPlan = Object.fromEntries(PLANES.map((p) => [p, { cantidad: 0, total: 0 }])) as ResumenMes['porPlan']
  let total = 0
  for (const p of delMes) {
    porPlan[p.plan].cantidad++
    porPlan[p.plan].total += p.monto ?? 0
    total += p.monto ?? 0
  }
  // Redondeo a centavos: evita 0.1 + 0.2 = 0.30000000000000004
  const r = (n: number) => Math.round(n * 100) / 100
  for (const p of PLANES) porPlan[p].total = r(porPlan[p].total)
  return { total: r(total), cantidad: delMes.length, sinMonto: delMes.filter((p) => p.monto === undefined).length, porPlan, pagos: delMes }
}

/** Suma `n` meses a 'aaaa-mm' (negativo = hacia atrás). */
export function moverMes(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number)
  const d = new Date(Date.UTC(a, m - 1 + n, 1))
  return d.toISOString().slice(0, 7)
}

/** 'aaaa-mm' → "diciembre de 2026" */
export const nombreMes = (mes: string) => new Date(`${mes}-15T12:00`).toLocaleDateString('es', { month: 'long', year: 'numeric' })
