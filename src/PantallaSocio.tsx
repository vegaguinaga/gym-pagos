// Ficha de un socio: estado, registrar/editar pagos e historial.
import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { borrarPago, borrarSocio, db, editarSocio, guardarPago } from './data/db'
import {
  errorPago, esFecha, estadoSocio, ETIQUETA_PLAN, hoy, leerMonto, MAX_MONTO, PLANES, textoDias, vencimiento,
  type Pago, type Plan, type Socio,
} from './domain/fechas'
import { FormSocio } from './NuevoSocio'
import { Cabecera, fechaCorta } from './ui'

const COLOR = { vencido: 'text-red-400', pronto: 'text-amber-300', al_dia: 'text-lime-300', sin_pagos: 'text-neutral-400' }

export function PantallaSocio({ id }: { id: number }) {
  const datos = useLiveQuery(async () => ({
    socio: await db.socios.get(id),
    pagos: await db.pagos.where('socioId').equals(id).toArray(),
  }), [id])
  const [editandoSocio, setEditandoSocio] = useState(false)
  const [editandoPago, setEditandoPago] = useState<Pago | null>(null)
  if (!datos) return null
  const { socio, pagos } = datos
  if (!socio) {
    return (
      <main className="mx-auto flex max-w-lg flex-col gap-4 p-4">
        <Cabecera titulo="Socio no encontrado" />
      </main>
    )
  }
  const estado = estadoSocio(pagos, hoy())
  const historial = [...pagos].sort((a, b) => b.fechaPago.localeCompare(a.fechaPago) || (b.id ?? 0) - (a.id ?? 0))

  async function borrar() {
    const n = pagos.length
    if (!confirm(`¿Borrar a ${socio!.nombre}${n ? ` y sus ${n} pago${n === 1 ? '' : 's'}` : ''}? No se puede deshacer.`)) return
    await borrarSocio(id)
    location.replace('#/')
  }

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-4 p-4 pb-16">
      <Cabecera titulo={socio.nombre}>
        <button onClick={() => setEditandoSocio(!editandoSocio)} className="boton-secundario">
          {editandoSocio ? 'Cerrar' : 'Editar'}
        </button>
      </Cabecera>

      {editandoSocio ? (
        <EditarSocio socio={socio} onListo={() => setEditandoSocio(false)} onBorrar={borrar} />
      ) : (
        socio.telefono && (
          <a href={`tel:${socio.telefono}`} className="text-lime-300 underline">📞 {socio.telefono}</a>
        )
      )}

      <p className={`text-lg font-semibold ${COLOR[estado.estado]}`}>
        {estado.dias === undefined ? 'Sin pagos registrados' : `${textoDias(estado.dias)} (${fechaCorta(estado.vence!)})`}
      </p>

      <FormPago
        // key: reinicia el formulario al cambiar entre registrar y editar
        key={editandoPago?.id ?? 'nuevo'}
        socioId={id}
        pago={editandoPago}
        planAnterior={historial[0]?.plan}
        onListo={() => setEditandoPago(null)}
      />

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-neutral-400">Historial de pagos ({pagos.length})</h2>
        {historial.length === 0 && <p className="text-sm text-neutral-400">Todavía no hay pagos.</p>}
        {historial.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl bg-neutral-900 px-4 py-2">
            <div className="text-sm">
              <p className="font-medium">
                {fechaCorta(p.fechaPago)} · {ETIQUETA_PLAN[p.plan]}
                {p.monto !== undefined && ` · $${p.monto.toLocaleString('es')}`}
              </p>
              <p className="text-neutral-400">Vence {fechaCorta(p.vence)}</p>
            </div>
            <div className="flex gap-1">
              <button onClick={() => { setEditandoPago(p); scrollTo(0, 0) }} className="boton-secundario" aria-label="Editar pago">✏️</button>
              <button
                onClick={() => confirm(`¿Borrar el pago del ${fechaCorta(p.fechaPago)}?`) && borrarPago(p.id!)}
                className="boton-secundario"
                aria-label="Borrar pago"
              >🗑️</button>
            </div>
          </div>
        ))}
      </section>
    </main>
  )
}

function EditarSocio({ socio, onListo, onBorrar }: { socio: Socio; onListo: () => void; onBorrar: () => void }) {
  const [nombre, setNombre] = useState(socio.nombre)
  const [telefono, setTelefono] = useState(socio.telefono ?? '')

  async function guardar(e: FormEvent) {
    e.preventDefault()
    const n = nombre.trim().replace(/\s+/g, ' ')
    if (!n) return
    await editarSocio(socio.id!, { nombre: n, telefono: telefono.trim() || undefined })
    onListo()
  }

  return (
    <>
      <FormSocio nombre={nombre} telefono={telefono} setNombre={setNombre} setTelefono={setTelefono} onSubmit={guardar} boton="Guardar cambios" />
      <button onClick={onBorrar} className="boton-secundario text-red-400">Borrar socio</button>
    </>
  )
}

function FormPago({ socioId, pago, planAnterior, onListo }: { socioId: number; pago: Pago | null; planAnterior?: Plan; onListo: () => void }) {
  const fechaHoy = hoy()
  const [fechaPago, setFechaPago] = useState(pago?.fechaPago ?? fechaHoy)
  const [plan, setPlan] = useState<Plan>(pago?.plan ?? planAnterior ?? 'mes')
  // null = vencimiento calculado; texto = puesto a mano
  const [venceManual, setVenceManual] = useState<string | null>(pago?.vence ?? null)
  const [monto, setMonto] = useState(pago?.monto?.toString() ?? '')
  const [mensaje, setMensaje] = useState<string | null>(null)
  const vence = venceManual ?? (esFecha(fechaPago) ? vencimiento(fechaPago, plan) : '')

  // Cambiar fecha o plan vuelve a calcular el vencimiento
  const cambiarFecha = (v: string) => { setFechaPago(v); setVenceManual(null) }
  const cambiarPlan = (p: Plan) => { setPlan(p); setVenceManual(null) }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    const error = errorPago(fechaPago, vence, fechaHoy)
    const m = leerMonto(monto)
    if (error) return setMensaje(error)
    if (m === undefined) return setMensaje(`Escribe un monto válido (hasta ${MAX_MONTO.toLocaleString('es')}) o déjalo vacío.`)
    await guardarPago({ ...(pago?.id && { id: pago.id }), socioId, fechaPago, plan, vence, ...(m !== null && { monto: m }) })
    setMensaje(pago ? '✓ Pago corregido' : '✓ Pago registrado')
    setMonto('')
    if (pago) onListo()
  }

  return (
    <form onSubmit={guardar} className="flex flex-col gap-3 rounded-xl bg-neutral-900 p-4">
      <h2 className="font-semibold">{pago ? '✏️ Corregir pago' : '💵 Registrar pago'}</h2>
      <fieldset>
        <legend className="mb-1 text-sm text-neutral-400">Plan</legend>
        <div className="grid grid-cols-3 gap-2">
          {PLANES.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => cambiarPlan(p)}
              aria-pressed={plan === p}
              className={`min-h-11 rounded-lg font-medium ${plan === p ? 'bg-lime-400 text-neutral-950' : 'bg-neutral-800 text-neutral-200'}`}
            >
              {ETIQUETA_PLAN[p]}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-sm text-neutral-400">Fecha del pago</span>
          <input type="date" value={fechaPago} max={fechaHoy} onChange={(e) => cambiarFecha(e.target.value)} required className="campo" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-neutral-400">Vence {venceManual === null ? '(calculado)' : '(a mano)'}</span>
          <input type="date" value={vence} min={fechaPago} onChange={(e) => setVenceManual(e.target.value)} required className="campo" />
        </label>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-neutral-400">Monto (opcional)</span>
        <input inputMode="decimal" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="Ej. 30" className="campo" />
      </label>
      {mensaje && <p className="text-sm text-amber-200" role="status">{mensaje}</p>}
      <div className="flex gap-2">
        <button className="boton flex-1">{pago ? 'Guardar cambios' : 'Registrar pago'}</button>
        {pago && <button type="button" onClick={onListo} className="boton-secundario">Cancelar</button>}
      </div>
    </form>
  )
}
