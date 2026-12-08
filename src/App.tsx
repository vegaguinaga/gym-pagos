// Pantalla principal: socios agrupados por estado de pago, con búsqueda. Rutas por #hash (el botón Atrás funciona).
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from './data/db'
import { estadoSocio, hoy, normalizar, textoDias, type Estado, type EstadoSocio, type Socio } from './domain/fechas'
import { NuevoSocio } from './NuevoSocio'
import { necesitaCopia, Respaldo } from './Respaldo'
import { PantallaSocio } from './PantallaSocio'
import { fechaCorta } from './ui'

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
  return <Inicio />
}

const GRUPOS: { estado: Estado; titulo: string; color: string }[] = [
  { estado: 'vencido', titulo: 'Vencidos', color: 'text-red-400' },
  { estado: 'pronto', titulo: 'Vencen pronto', color: 'text-amber-300' },
  { estado: 'sin_pagos', titulo: 'Sin pagos registrados', color: 'text-neutral-400' },
  { estado: 'al_dia', titulo: 'Al día', color: 'text-lime-300' },
]

function Inicio() {
  const datos = useLiveQuery(async () => ({ socios: await db.socios.toArray(), pagos: await db.pagos.toArray() }))
  const [busqueda, setBusqueda] = useState('')
  if (!datos) return null
  const fechaHoy = hoy()
  const q = normalizar(busqueda)
  const filas = datos.socios
    .filter((s) => normalizar(s.nombre).includes(q))
    .map((s) => ({ socio: s, ...estadoSocio(datos.pagos.filter((p) => p.socioId === s.id), fechaHoy) }))
    // Los más urgentes primero; a igual fecha, por nombre
    .sort((a, b) => (a.dias ?? 0) - (b.dias ?? 0) || a.socio.nombre.localeCompare(b.socio.nombre, 'es'))

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-4 p-4 pb-16">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">Pagos del Gym</h1>
        <div className="flex gap-2">
          <a href="#/copia" className="boton-secundario">Copia</a>
          <a href="#/nuevo" className="boton">+ Socio</a>
        </div>
      </header>

      {necesitaCopia(datos.pagos.length) && (
        <a href="#/copia" className="rounded-xl bg-amber-950 p-3 text-sm text-amber-200">
          ⚠️ Haz una copia de seguridad: si pierdes el teléfono sin copia, se pierden los pagos. <u>Hacer copia</u>
        </a>
      )}

      {datos.socios.length === 0 ? (
        <p className="py-10 text-center text-neutral-400">Todavía no hay socios. Toca «+ Socio» para empezar.</p>
      ) : (
        <>
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre…"
            aria-label="Buscar socio por nombre"
            className="campo"
          />
          {filas.length === 0 && <p className="text-center text-neutral-400">Nadie se llama así.</p>}
          {GRUPOS.map((g) => {
            const lista = filas.filter((f) => f.estado === g.estado)
            if (lista.length === 0) return null
            return (
              <section key={g.estado} className="flex flex-col gap-2">
                <h2 className={`text-sm font-semibold ${g.color}`}>
                  {g.titulo} ({lista.length})
                </h2>
                {lista.map((f) => <FilaSocio key={f.socio.id} {...f} color={g.color} />)}
              </section>
            )
          })}
        </>
      )}
    </main>
  )
}

function FilaSocio({ socio, vence, dias, color }: EstadoSocio & { socio: Socio; color: string }) {
  return (
    <a href={`#/socio/${socio.id}`} className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-neutral-900 px-4 py-2 active:bg-neutral-800">
      <span className="font-medium">{socio.nombre}</span>
      {vence !== undefined && dias !== undefined && (
        <span className="text-right text-sm">
          <span className={color}>{textoDias(dias)}</span>
          <br />
          <span className="text-neutral-400">{fechaCorta(vence)}</span>
        </span>
      )}
    </a>
  )
}
