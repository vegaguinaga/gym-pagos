// Resumen de ingresos del mes: total cobrado, desglose por plan y lista de pagos.
import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from './data/db'
import { ETIQUETA_PLAN, hoy, PLANES } from './domain/fechas'
import { moverMes, nombreMes, resumenMes } from './domain/ingresos'
import { formatoMonto } from './domain/whatsapp'
import { Cabecera, fechaCorta } from './ui'

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

const Flecha = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

export function Ingresos() {
  const mesActual = hoy().slice(0, 7)
  const [mes, setMes] = useState(mesActual)
  const datos = useLiveQuery(async () => ({ socios: await db.socios.toArray(), pagos: await db.pagos.toArray() }))
  if (!datos) return null
  const r = resumenMes(datos.pagos, mes)
  const nombres = new Map(datos.socios.map((s) => [s.id, s.nombre]))

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-5 px-4 pt-5 pb-16">
      <Cabecera titulo="Ingresos" />

      <nav className="flex items-center justify-between gap-2" aria-label="Elegir mes">
        <button onClick={() => setMes(moverMes(mes, -1))} className="boton-secundario" aria-label="Mes anterior">
          <Flecha d="M15 18l-6-6 6-6" />
        </button>
        <h2 className="font-semibold first-letter:uppercase" aria-live="polite">{nombreMes(mes)}</h2>
        <button onClick={() => setMes(moverMes(mes, 1))} disabled={mes >= mesActual} className="boton-secundario disabled:opacity-30" aria-label="Mes siguiente">
          <Flecha d="M9 18l6-6-6-6" />
        </button>
      </nav>

      <section className="panel flex flex-col gap-1 p-5">
        <p className="etiqueta">{mes === mesActual ? 'Cobrado en lo que va del mes' : 'Cobrado en el mes'}</p>
        <p className="marcador text-6xl">{formatoMonto(r.total)}</p>
        <p className="text-tenue">{plural(r.cantidad, 'pago registrado', 'pagos registrados')}</p>
        {r.sinMonto > 0 && (
          <p className="mt-2 rounded-lg bg-pronto-suave p-2 text-sm">
            {plural(r.sinMonto, 'pago no tiene', 'pagos no tienen')} monto y no {r.sinMonto === 1 ? 'suma' : 'suman'} al total. Corrígelos desde la ficha del socio.
          </p>
        )}
      </section>

      {r.cantidad > 0 && (
        <>
          <section className="flex flex-col gap-2">
            <h2 className="font-semibold">Por plan</h2>
            <ul className="panel divide-y divide-linea">
              {PLANES.filter((p) => r.porPlan[p].cantidad > 0).map((p) => (
                <li key={p} className="flex items-baseline justify-between gap-3 px-4 py-3">
                  <span>
                    <span className="font-semibold">{ETIQUETA_PLAN[p]}</span>{' '}
                    <span className="text-sm text-tenue">{plural(r.porPlan[p].cantidad, 'pago', 'pagos')}</span>
                  </span>
                  <span className="font-semibold">{formatoMonto(r.porPlan[p].total)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="flex items-baseline gap-2 font-semibold">
              Pagos del mes <span className="text-sm font-medium text-tenue">{r.cantidad}</span>
            </h2>
            <ul className="panel divide-y divide-linea">
              {r.pagos.map((p) => (
                <li key={p.id}>
                  <a href={`#/socio/${p.socioId}`} className="flex items-center justify-between gap-3 px-4 py-3 active:bg-fondo">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{nombres.get(p.socioId) ?? 'Socio borrado'}</span>
                      <span className="block text-sm text-tenue">
                        {fechaCorta(p.fechaPago)}, {ETIQUETA_PLAN[p.plan].toLowerCase()}
                      </span>
                    </span>
                    <span className={p.monto === undefined ? 'text-sm text-tenue' : 'font-semibold'}>
                      {p.monto === undefined ? 'Sin monto' : formatoMonto(p.monto)}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      {r.cantidad === 0 && <p className="text-center text-tenue">No hay pagos registrados en {nombreMes(mes)}.</p>}
    </main>
  )
}
