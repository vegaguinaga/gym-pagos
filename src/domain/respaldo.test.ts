import { describe, expect, it } from 'vitest'
import { crearRespaldo, validarRespaldo } from './respaldo'

const socios = [{ id: 1, nombre: 'Ana', telefono: '555' }, { id: 2, nombre: 'Luis' }]
const pagos = [{ id: 1, socioId: 1, fechaPago: '2026-12-01', plan: 'mes' as const, vence: '2027-01-01', monto: 30 }]

describe('respaldo', () => {
  it('una copia recién creada es válida (ida y vuelta por JSON)', () => {
    const r = validarRespaldo(JSON.parse(JSON.stringify(crearRespaldo(socios, pagos))))
    expect(r.ok && r.respaldo.socios).toEqual(socios)
  })
  it('rechaza archivos ajenos, más nuevos o dañados', () => {
    expect(validarRespaldo({ app: 'gymcoach' }).ok).toBe(false)
    expect(validarRespaldo({ ...crearRespaldo(socios, pagos), version: 99 }).ok).toBe(false)
    expect(validarRespaldo(crearRespaldo([{ id: 1, nombre: '' }], [])).ok).toBe(false)
    expect(validarRespaldo(crearRespaldo(socios, [{ ...pagos[0], vence: '2027-02-30' }])).ok).toBe(false)
  })
  it('rechaza pagos de socios que no están y socios repetidos', () => {
    expect(validarRespaldo(crearRespaldo(socios, [{ ...pagos[0], socioId: 9 }])).ok).toBe(false)
    expect(validarRespaldo(crearRespaldo([socios[0], socios[0]], [])).ok).toBe(false)
  })
})
