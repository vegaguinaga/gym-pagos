import { describe, expect, it } from 'vitest'
import { diasEntre, errorPago, esFecha, estadoSocio, hoy, leerMonto, normalizar, textoDias, vencimiento, type Pago } from './fechas'

const pago = (vence: string): Pago => ({ socioId: 1, fechaPago: '2026-01-01', plan: 'mes', vence })

describe('vencimiento', () => {
  it('semana y quincena suman 7 y 15 días, cruzando mes y año', () => {
    expect(vencimiento('2026-12-28', 'semana')).toBe('2027-01-04')
    expect(vencimiento('2026-02-20', 'quincena')).toBe('2026-03-07')
  })
  it('mes = mismo día del mes siguiente', () => {
    expect(vencimiento('2026-03-15', 'mes')).toBe('2026-04-15')
    expect(vencimiento('2026-12-10', 'mes')).toBe('2027-01-10')
  })
  it('si el día no existe, usa el último del mes', () => {
    expect(vencimiento('2026-01-31', 'mes')).toBe('2026-02-28')
    expect(vencimiento('2028-01-31', 'mes')).toBe('2028-02-29')
    expect(vencimiento('2026-03-31', 'mes')).toBe('2026-04-30')
  })
  it('rechaza fechas inválidas', () => {
    expect(() => vencimiento('2026-02-30', 'mes')).toThrow()
  })
})

describe('fechas', () => {
  it('esFecha valida días reales', () => {
    expect(esFecha('2028-02-29')).toBe(true)
    expect(esFecha('2026-02-29')).toBe(false)
    expect(esFecha('8/12/2026')).toBe(false)
  })
  it('hoy usa la hora local', () => {
    expect(hoy(new Date(2026, 11, 8, 23, 59))).toBe('2026-12-08')
    expect(hoy(new Date(2026, 11, 8, 0, 1))).toBe('2026-12-08')
  })
  it('diasEntre cuenta días de calendario', () => {
    expect(diasEntre('2026-12-08', '2026-12-08')).toBe(0)
    expect(diasEntre('2026-12-08', '2027-01-08')).toBe(31)
    expect(diasEntre('2026-12-08', '2026-12-05')).toBe(-3)
  })
})

describe('estadoSocio', () => {
  const h = '2026-12-08'
  it('sin pagos', () => expect(estadoSocio([], h)).toEqual({ estado: 'sin_pagos' }))
  it('vencido, pronto y al día según los días que faltan', () => {
    expect(estadoSocio([pago('2026-12-07')], h)).toMatchObject({ estado: 'vencido', dias: -1 })
    expect(estadoSocio([pago('2026-12-08')], h)).toMatchObject({ estado: 'pronto', dias: 0 })
    expect(estadoSocio([pago('2026-12-11')], h)).toMatchObject({ estado: 'pronto', dias: 3 })
    expect(estadoSocio([pago('2026-12-12')], h)).toMatchObject({ estado: 'al_dia', dias: 4 })
  })
  it('cuenta el vencimiento más lejano aunque el pago esté antes en la lista', () => {
    expect(estadoSocio([pago('2027-01-08'), pago('2026-11-01')], h)).toMatchObject({ estado: 'al_dia', vence: '2027-01-08' })
  })
})

describe('textos y entradas', () => {
  it('textoDias', () => {
    expect(textoDias(0)).toBe('Vence hoy')
    expect(textoDias(1)).toBe('Vence mañana')
    expect(textoDias(5)).toBe('Vence en 5 días')
    expect(textoDias(-1)).toBe('Venció ayer')
    expect(textoDias(-4)).toBe('Venció hace 4 días')
  })
  it('normalizar ignora tildes y mayúsculas', () => {
    expect(normalizar(' José Ñúñez ')).toBe('jose nunez')
  })
  it('leerMonto', () => {
    expect(leerMonto('')).toBeNull()
    expect(leerMonto('25,5')).toBe(25.5)
    expect(leerMonto('1,500')).toBe(1500)
    expect(leerMonto('12,000.50')).toBe(12000.5)
    expect(leerMonto('1 500')).toBe(1500)
    expect(leerMonto('-3')).toBeUndefined()
    expect(leerMonto('abc')).toBeUndefined()
  })
  it('errorPago', () => {
    const h = '2026-12-08'
    expect(errorPago('2026-12-08', '2027-01-08', h)).toBeNull()
    expect(errorPago('2026-12-09', '2027-01-09', h)).toMatch(/futura/)
    expect(errorPago('2026-12-08', '2026-12-08', h)).toMatch(/después/)
    expect(errorPago('', '2027-01-08', h)).toMatch(/fecha del pago/)
  })
})
