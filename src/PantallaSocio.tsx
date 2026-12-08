// Ficha de un socio: estado, registrar/editar pagos e historial.
import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { borrarPago, borrarSocio, db, editarSocio, guardarPago } from './data/db'
import {
  errorPago, esFecha, estadoSocio, ETIQUETA_PLAN, hoy, leerMonto, MAX_MONTO, PLANES, vencimiento,
  type Pago, type Plan, type Socio,
} from './domain/fechas'
import { enlaceWhatsApp, formatoMonto, mensajePago, numeroWhatsApp } from './domain/whatsapp'
import { FormSocio } from './NuevoSocio'
import { Cabecera, Dias, fechaCorta, TONO } from './ui'

const TITULO_ESTADO = { vencido: 'Pago vencido', pronto: 'Vence pronto', al_dia: 'Al día', sin_pagos: 'Sin pagos registrados' }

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
        <p className="text-tenue">Puede que lo hayan borrado. Vuelve al inicio para ver la lista.</p>
      </main>
    )
  }
  const estado = estadoSocio(pagos, hoy())
  const tono = TONO[estado.estado]
  const historial = [...pagos].sort((a, b) => b.fechaPago.localeCompare(a.fechaPago) || (b.id ?? 0) - (a.id ?? 0))

  async function borrar() {
    const n = pagos.length
    if (!confirm(`¿Borrar a ${socio!.nombre}${n ? ` y sus ${n} pago${n === 1 ? '' : 's'}` : ''}? No se puede deshacer.`)) return
    await borrarSocio(id)
    location.replace('#/')
  }

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-5 px-4 pt-5 pb-16">
      <Cabecera titulo={socio.nombre}>
        <button onClick={() => setEditandoSocio(!editandoSocio)} className="boton-secundario text-sm">
          {editandoSocio ? 'Cerrar' : 'Editar'}
        </button>
      </Cabecera>

      {editandoSocio && <EditarSocio socio={socio} onListo={() => setEditandoSocio(false)} onBorrar={borrar} />}

      {/* Estado del socio: lo primero que se mira al abrir la ficha */}
      <section className={`flex items-center gap-4 rounded-xl p-5 ${tono.suave} ${tono.texto}`}>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold">{TITULO_ESTADO[estado.estado]}</p>
          <p className="text-tinta">
            {estado.vence ? `${estado.dias! < 0 ? 'Venció el' : 'Vence el'} ${fechaCorta(estado.vence)}` : 'Registra su primer pago abajo.'}
          </p>
        </div>
        {estado.dias !== undefined && <Dias dias={estado.dias} grande />}
      </section>

      {socio.telefono && !editandoSocio && (
        <a href={`tel:${socio.telefono}`} className="boton-secundario justify-start gap-3 px-4">
          <svg viewBox="0 0 24 24" className="size-5 text-tenue" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1.9.4 1.8.7 2.7a2 2 0 01-.5 2.1L8 9.8a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.7.7a2 2 0 011.7 2z" />
          </svg>
          <span className="flex-1 text-left">Llamar al {socio.telefono}</span>
        </a>
      )}

      <FormPago
        // key: reinicia el formulario al cambiar entre registrar y editar
        key={editandoPago?.id ?? 'nuevo'}
        socio={socio}
        pago={editandoPago}
        planAnterior={historial[0]?.plan}
        onListo={() => setEditandoPago(null)}
      />

      <section className="flex flex-col gap-2">
        <h2 className="flex items-baseline gap-2 font-semibold">
          Historial de pagos <span className="text-sm font-medium text-tenue">{pagos.length}</span>
        </h2>
        {historial.length === 0 ? (
          <p className="text-sm text-tenue">Aquí aparecerá cada pago que registres.</p>
        ) : (
          <ul className="panel divide-y divide-linea">
            {historial.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-3 pr-2 pl-4">
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold">{fechaCorta(p.fechaPago)}</span>
                    {p.monto !== undefined && <span className="font-semibold">{formatoMonto(p.monto)}</span>}
                  </p>
                  <p className="text-sm text-tenue">
                    {ETIQUETA_PLAN[p.plan]}, vence {fechaCorta(p.vence)}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => { setEditandoPago(p); scrollTo(0, 0) }} className="boton-secundario border-transparent" aria-label={`Corregir el pago del ${fechaCorta(p.fechaPago)}`}>
                    <svg viewBox="0 0 24 24" className="size-5 text-tenue" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => confirm(`¿Borrar el pago del ${fechaCorta(p.fechaPago)}?`) && borrarPago(p.id!)}
                    className="boton-secundario border-transparent"
                    aria-label={`Borrar el pago del ${fechaCorta(p.fechaPago)}`}
                  >
                    <svg viewBox="0 0 24 24" className="size-5 text-tenue" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
                    </svg>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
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
    <div className="flex flex-col gap-2">
      <FormSocio nombre={nombre} telefono={telefono} setNombre={setNombre} setTelefono={setTelefono} onSubmit={guardar} boton="Guardar cambios" />
      <button onClick={onBorrar} className="boton-secundario text-vencido">Borrar socio</button>
    </div>
  )
}

function FormPago({ socio, pago, planAnterior, onListo }: { socio: Socio; pago: Pago | null; planAnterior?: Plan; onListo: () => void }) {
  const fechaHoy = hoy()
  const [fechaPago, setFechaPago] = useState(pago?.fechaPago ?? fechaHoy)
  const [plan, setPlan] = useState<Plan>(pago?.plan ?? planAnterior ?? 'mes')
  // null = vencimiento calculado; texto = puesto a mano
  const [venceManual, setVenceManual] = useState<string | null>(pago?.vence ?? null)
  const [monto, setMonto] = useState(pago?.monto?.toString() ?? '')
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null)
  // Enlace de WhatsApp del último pago registrado (por si no se abrió solo o hay que reenviarlo)
  const [whatsapp, setWhatsapp] = useState<string | null>(null)
  const vence = venceManual ?? (esFecha(fechaPago) ? vencimiento(fechaPago, plan) : '')

  // Cambiar fecha o plan vuelve a calcular el vencimiento
  const cambiarFecha = (v: string) => { setFechaPago(v); setVenceManual(null) }
  const cambiarPlan = (p: Plan) => { setPlan(p); setVenceManual(null) }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    const error = errorPago(fechaPago, vence, fechaHoy)
    const m = leerMonto(monto)
    if (error) return setMensaje({ ok: false, texto: error })
    if (m === undefined) return setMensaje({ ok: false, texto: `Escribe un monto válido (hasta ${MAX_MONTO.toLocaleString('es')}) o déjalo vacío.` })
    const nuevo: Pago = { ...(pago?.id && { id: pago.id }), socioId: socio.id!, fechaPago, plan, vence, ...(m !== null && { monto: m }) }
    await guardarPago(nuevo)
    if (pago) {
      setMensaje({ ok: true, texto: 'Pago corregido.' })
      setMonto('')
      return onListo()
    }
    const numero = numeroWhatsApp(socio.telefono)
    const enlace = numero && enlaceWhatsApp(numero, mensajePago(socio.nombre, nuevo))
    setWhatsapp(enlace)
    setMensaje({
      ok: true,
      texto: enlace ? 'Pago registrado. Abriendo WhatsApp con el comprobante…' : socio.telefono
        ? 'Pago registrado. El teléfono no parece válido para WhatsApp: corrígelo en Editar.'
        : 'Pago registrado. Agrega su teléfono en Editar para enviarle el comprobante por WhatsApp.',
    })
    // Abre WhatsApp con el mensaje listo; el encargado solo toca Enviar
    if (enlace) window.open(enlace, '_blank', 'noopener')
    setMonto('')
  }

  return (
    <form onSubmit={guardar} className={`panel flex flex-col gap-4 p-4 ${pago ? 'border-tinta ring-1 ring-tinta' : ''}`}>
      <h2 className="font-semibold">{pago ? 'Corregir pago' : 'Registrar pago'}</h2>
      <fieldset>
        <legend className="etiqueta mb-1.5">Plan</legend>
        {/* Control segmentado: una sola pieza, como un selector físico */}
        <div className="grid grid-cols-3 rounded-lg bg-fondo p-1">
          {PLANES.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => cambiarPlan(p)}
              aria-pressed={plan === p}
              className={`min-h-11 rounded-md font-semibold ${plan === p ? 'bg-papel text-tinta shadow-sm' : 'text-tenue'}`}
            >
              {ETIQUETA_PLAN[p]}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="etiqueta">Fecha del pago</span>
          <input type="date" value={fechaPago} max={fechaHoy} onChange={(e) => cambiarFecha(e.target.value)} required className="campo" />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="etiqueta">Vence {venceManual === null ? '(calculado)' : '(a mano)'}</span>
          <input type="date" value={vence} min={fechaPago} onChange={(e) => setVenceManual(e.target.value)} required className="campo" />
        </label>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="etiqueta">Monto (opcional)</span>
        <input inputMode="decimal" value={monto} onChange={(e) => setMonto(e.target.value)} placeholder="Ej. 30" className="campo" />
      </label>
      {mensaje && (
        <p className={`text-sm font-medium ${mensaje.ok ? 'text-aldia' : 'text-vencido'}`} role="status">{mensaje.texto}</p>
      )}
      {whatsapp && (
        <a href={whatsapp} target="_blank" rel="noopener" className="boton-secundario gap-2 border-aldia text-aldia">
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
            <path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.6.8-.8 1-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 001.7-1.2 2.2 2.2 0 00.2-1.2c-.1-.1-.3-.2-.5-.3z" />
          </svg>
          Enviar comprobante por WhatsApp
        </a>
      )}
      <div className="flex gap-2">
        <button className="boton flex-1">{pago ? 'Guardar cambios' : 'Registrar pago'}</button>
        {pago && <button type="button" onClick={onListo} className="boton-secundario">Cancelar</button>}
      </div>
    </form>
  )
}
