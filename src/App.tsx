// Pantalla principal: socios agrupados por estado de pago, con búsqueda. Rutas por #hash (el botón Atrás funciona).
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from './data/db'
import { estadoSocio, hoy, normalizar, type Estado, type EstadoSocio, type Socio } from './domain/fechas'
import { resumenMes } from './domain/ingresos'
import { formatoMonto } from './domain/whatsapp'
import { Ingresos } from './Ingresos'
import { NuevoSocio } from './NuevoSocio'
import { necesitaCopia, Respaldo } from './Respaldo'
import { PantallaSocio } from './PantallaSocio'
import { yaRecordado } from './domain/whatsapp'
import { BotonRecordatorio, Dias, fechaCorta, TONO } from './ui'

function useRuta() {
  const [ruta, setRuta] = useState(location.hash)
  useEffect(() => {
    const cambiar = () => {
      setRuta(location.hash)
      scrollTo(0, 0)
    }
    addEventListener('hashchange', cambiar)
    return () => removeEventListener('hashchange', cambiar)
  }, [])
  return ruta
}

export default function App() {
  const ruta = useRuta()
  const socio = /^#\/socio\/(\d+)$/.exec(ruta)
  if (socio) return <PantallaSocio id={Number(socio[1])} />
  if (ruta === '#/nuevo') return <NuevoSocio />
  if (ruta === '#/copia') return <Respaldo />
  if (ruta === '#/ingresos') return <Ingresos />
  return <Inicio />
}

const GRUPOS: { estado: Estado; titulo: string; resumen: (n: number) => string }[] = [
  { estado: 'vencido', titulo: 'Vencidos', resumen: (n) => (n === 1 ? 'vencido' : 'vencidos') },
  { estado: 'pronto', titulo: 'Vencen pronto', resumen: () => 'vencen pronto' },
  { estado: 'sin_pagos', titulo: 'Sin pagos registrados', resumen: () => 'sin pagos' },
  { estado: 'al_dia', titulo: 'Al día', resumen: () => 'al día' },
]

function Inicio() {
  const datos = useLiveQuery(async () => ({ socios: await db.socios.toArray(), pagos: await db.pagos.toArray() }))
  const [busqueda, setBusqueda] = useState('')
  if (!datos) return null
  const fechaHoy = hoy()
  const todas = datos.socios
    .map((s) => ({ socio: s, ...estadoSocio(datos.pagos.filter((p) => p.socioId === s.id), fechaHoy) }))
    // Los más urgentes primero; a igual fecha, por nombre
    .sort((a, b) => (a.dias ?? 0) - (b.dias ?? 0) || a.socio.nombre.localeCompare(b.socio.nombre, 'es'))
  const q = normalizar(busqueda)
  const filas = todas.filter((f) => normalizar(f.socio.nombre).includes(q))
  const conteo = GRUPOS.map((g) => ({ ...g, n: todas.filter((f) => f.estado === g.estado).length })).filter((g) => g.n > 0)
  const fechaLarga = new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-5 px-4 pt-5 pb-28">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="marcador text-4xl">Pagos del gym</h1>
          <p className="mt-1 text-tenue first-letter:uppercase">{fechaLarga}</p>
        </div>
        <a href="#/copia" className="boton-secundario gap-2 text-sm">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
          </svg>
          Copia
        </a>
      </header>

      {conteo.length > 0 && (
        <section aria-label="Resumen de socios" className="flex flex-col gap-2">
          {/* Barra proporcional: de un vistazo, cuánta gente debe */}
          <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
            {conteo.map((g) => (
              <div key={g.estado} className={TONO[g.estado].barra} style={{ flexGrow: g.n }} />
            ))}
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {conteo.map((g) => (
              <li key={g.estado} className="flex items-center gap-1.5">
                <span className={`size-2.5 rounded-full ${TONO[g.estado].barra}`} aria-hidden="true" />
                <strong className="font-semibold">{g.n}</strong> <span className="text-tenue">{g.resumen(g.n)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {datos.pagos.length > 0 && (
        <a href="#/ingresos" className="panel flex items-center justify-between gap-3 px-4 py-3 active:bg-fondo">
          <span>
            <span className="block text-sm text-tenue">Cobrado en {new Date().toLocaleDateString('es', { month: 'long' })}</span>
            <span className="marcador block text-2xl">{formatoMonto(resumenMes(datos.pagos, fechaHoy.slice(0, 7)).total)}</span>
          </span>
          <span className="flex items-center gap-1 text-sm font-semibold">
            Ver ingresos
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </span>
        </a>
      )}

      {necesitaCopia(datos.pagos.length) && (
        <a href="#/copia" className="flex items-center gap-3 rounded-xl bg-pronto-suave p-3 text-sm text-tinta">
          <span className="text-pronto" aria-hidden="true">●</span>
          <span className="flex-1">Haz una copia de seguridad. Si pierdes el teléfono sin copia, se pierden los pagos.</span>
          <span className="font-semibold underline">Hacer copia</span>
        </a>
      )}

      {datos.socios.length === 0 ? (
        <div className="panel flex flex-col items-start gap-3 p-5">
          <p className="marcador text-2xl">Empieza pasando el cuaderno</p>
          <p className="text-tenue">Registra a cada socio y su último pago. La app calcula cuándo vence y te avisa quién debe.</p>
        </div>
      ) : (
        <>
          <label className="relative">
            <span className="sr-only">Buscar socio por nombre</span>
            <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-tenue" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4-4" />
            </svg>
            <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar socio" className="campo pl-10" />
          </label>
          {filas.length === 0 && <p className="text-center text-tenue">Ningún socio coincide con «{busqueda}».</p>}
          {GRUPOS.map((g) => {
            const lista = filas.filter((f) => f.estado === g.estado)
            if (lista.length === 0) return null
            return (
              <section key={g.estado} className="flex flex-col gap-2">
                <h2 className={`flex items-baseline gap-2 font-semibold ${TONO[g.estado].texto}`}>
                  {g.titulo} <span className="text-sm font-medium text-tenue">{lista.length}</span>
                </h2>
                <ul className="panel divide-y divide-linea overflow-hidden">
                  {lista.map((f) => <FilaSocio key={f.socio.id} {...f} />)}
                </ul>
              </section>
            )
          })}
        </>
      )}

      <a href="#/nuevo" className="boton fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] gap-2 shadow-lg shadow-tinta/25">
        <span className="text-xl leading-none" aria-hidden="true">+</span> Nuevo socio
      </a>
    </main>
  )
}

function FilaSocio({ socio, estado, vence, dias }: EstadoSocio & { socio: Socio }) {
  return (
    <li className="flex items-center">
      <a href={`#/socio/${socio.id}`} className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 pr-4 pl-3 active:bg-fondo">
        {/* Franja de color: el estado se ve aunque no se lea el texto */}
        <span className={`w-1 self-stretch rounded-full ${TONO[estado].barra}`} aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg font-semibold">{socio.nombre}</span>
          <span className="block text-sm text-tenue">
            {vence ? `${dias! < 0 ? 'Venció' : 'Vence'} ${fechaCorta(vence)}` : 'Toca para registrar su pago'}
          </span>
          {estado !== 'al_dia' && yaRecordado(socio.recordado, hoy()) && (
            <span className="block text-sm font-medium text-aldia">Ya se le recordó</span>
          )}
        </span>
        {dias !== undefined && (
          <span className={TONO[estado].texto}>
            <Dias dias={dias} />
          </span>
        )}
      </a>
      {/* A vencidos y a quienes vencen pronto */}
      {estado !== 'al_dia' && dias !== undefined && (
        <span className="pr-3">
          <BotonRecordatorio socio={socio} vence={vence!} dias={dias!} compacto />
        </span>
      )}
    </li>
  )
}
