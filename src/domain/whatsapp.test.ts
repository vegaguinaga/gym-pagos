import { describe, expect, it } from 'vitest'
import { enlaceWhatsApp, mensajePago, mensajeRecordatorio, numeroWhatsApp, yaRecordado } from './whatsapp'

describe('numeroWhatsApp', () => {
  it('agrega +505 a los números locales de 8 dígitos', () => {
    expect(numeroWhatsApp('8888 1234')).toBe('50588881234')
    expect(numeroWhatsApp('8888-1234')).toBe('50588881234')
  })
  it('respeta los números que ya traen código', () => {
    expect(numeroWhatsApp('+505 8888 1234')).toBe('50588881234')
    expect(numeroWhatsApp('+1 305 555 0101')).toBe('13055550101')
    expect(numeroWhatsApp('00505 8888 1234')).toBe('50588881234')
    expect(numeroWhatsApp('50588881234')).toBe('50588881234')
  })
  it('null si no hay teléfono o es muy corto', () => {
    expect(numeroWhatsApp(undefined)).toBeNull()
    expect(numeroWhatsApp('')).toBeNull()
    expect(numeroWhatsApp('5550001')).toBeNull()
  })
})

describe('mensajePago', () => {
  const pago = { socioId: 1, fechaPago: '2026-12-08', plan: 'mes' as const, vence: '2027-01-08' }
  it('incluye plan, fechas y saludo con el primer nombre', () => {
    const m = mensajePago('Ana Gómez', { ...pago, monto: 500 })
    expect(m).toMatch(/^Hola Ana,/)
    expect(m).toContain('Plan: Mes')
    expect(m).toContain('8 de diciembre de 2026')
    expect(m).toContain('Monto: C$ 500')
    expect(m).toContain('Vence: viernes, 8 de enero de 2027')
  })
  it('sin monto no muestra la línea', () => {
    expect(mensajePago('Luis', pago)).not.toContain('Monto')
  })
  it('el enlace codifica el texto', () => {
    expect(enlaceWhatsApp('50588881234', 'Hola Ana\n¡Gracias!')).toBe('https://wa.me/50588881234?text=Hola%20Ana%0A%C2%A1Gracias!')
  })
})

describe('recordatorio', () => {
  it('dice cuándo vence', () => {
    expect(mensajeRecordatorio('Ana Gómez', '2026-12-08', 0)).toMatch(/^Hola Ana, .*vence hoy, el martes, 8 de diciembre de 2026\./)
    expect(mensajeRecordatorio('Ana', '2026-12-09', 1)).toContain('vence mañana')
    expect(mensajeRecordatorio('Ana', '2026-12-11', 3)).toContain('vence en 3 días')
    expect(mensajeRecordatorio('Ana', '2026-12-07', -1)).toContain('venció ayer, el lunes, 7 de diciembre de 2026')
    expect(mensajeRecordatorio('Ana', '2026-11-08', -30)).toContain('venció hace 30 días')
  })
  it('yaRecordado solo cuenta recordatorios recientes', () => {
    expect(yaRecordado(undefined, '2026-12-08')).toBe(false)
    expect(yaRecordado('2026-12-08', '2026-12-08')).toBe(true)
    expect(yaRecordado('2026-12-05', '2026-12-08')).toBe(true)
    expect(yaRecordado('2026-11-08', '2026-12-08')).toBe(false)
  })
})
