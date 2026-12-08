import { describe, expect, it } from 'vitest'
import type { Pago } from './fechas'
import { moverMes, nombreMes, resumenMes } from './ingresos'

const p = (fechaPago: string, plan: Pago['plan'], monto?: number): Pago => ({ socioId: 1, fechaPago, plan, vence: '2027-01-01', ...(monto !== undefined && { monto }) })

describe('resumenMes', () => {
  const pagos = [
    p('2026-12-01', 'mes', 500),
    p('2026-12-15', 'semana', 150.1),
    p('2026-12-20', 'semana', 150.2),
    p('2026-12-31', 'quincena'),
    p('2026-11-30', 'mes', 500),
    p('2027-01-01', 'mes', 500),
  ]
  it('suma solo los pagos de ese mes, por fecha de pago', () => {
    const r = resumenMes(pagos, '2026-12')
    expect(r.total).toBe(800.3)
    expect(r.cantidad).toBe(4)
    expect(r.sinMonto).toBe(1)
  })
  it('desglosa por plan y ordena del más reciente', () => {
    const r = resumenMes(pagos, '2026-12')
    expect(r.porPlan.semana).toEqual({ cantidad: 2, total: 300.3 })
    expect(r.porPlan.quincena).toEqual({ cantidad: 1, total: 0 })
    expect(r.pagos.map((x) => x.fechaPago)).toEqual(['2026-12-31', '2026-12-20', '2026-12-15', '2026-12-01'])
  })
  it('mes vacío', () => {
    expect(resumenMes(pagos, '2026-06')).toMatchObject({ total: 0, cantidad: 0, sinMonto: 0 })
  })
})

describe('meses', () => {
  it('moverMes cruza años', () => {
    expect(moverMes('2026-12', 1)).toBe('2027-01')
    expect(moverMes('2026-01', -1)).toBe('2025-12')
  })
  it('nombreMes', () => expect(nombreMes('2026-12')).toBe('diciembre de 2026'))
})
