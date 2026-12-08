import { useState, type FormEvent } from 'react'
import { agregarSocio, db } from './data/db'
import { normalizar } from './domain/fechas'
import { Cabecera } from './ui'

export function NuevoSocio() {
  const [nombre, setNombre] = useState('')
  const [telefono, setTelefono] = useState('')

  async function guardar(e: FormEvent) {
    e.preventDefault()
    const n = nombre.trim().replace(/\s+/g, ' ')
    if (!n) return
    const repetido = (await db.socios.toArray()).some((s) => normalizar(s.nombre) === normalizar(n))
    if (repetido && !confirm(`Ya hay un socio llamado «${n}». ¿Agregarlo igual?`)) return
    const id = await agregarSocio({ nombre: n, ...(telefono.trim() && { telefono: telefono.trim() }) })
    // Directo a su ficha para registrar el primer pago
    location.replace(`#/socio/${id}`)
  }

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-4 p-4">
      <Cabecera titulo="Nuevo socio" />
      <FormSocio nombre={nombre} telefono={telefono} setNombre={setNombre} setTelefono={setTelefono} onSubmit={guardar} boton="Guardar socio" />
    </main>
  )
}

interface PropsForm {
  nombre: string
  telefono: string
  setNombre: (v: string) => void
  setTelefono: (v: string) => void
  onSubmit: (e: FormEvent) => void
  boton: string
}

/** Formulario de nombre y teléfono (también se usa para editar). */
export function FormSocio({ nombre, telefono, setNombre, setTelefono, onSubmit, boton }: PropsForm) {
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 rounded-xl bg-neutral-900 p-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm text-neutral-400">Nombre y apellido</span>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} required maxLength={80} autoFocus className="campo" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-neutral-400">Teléfono (opcional)</span>
        <input type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} maxLength={30} className="campo" />
      </label>
      <button className="boton">{boton}</button>
    </form>
  )
}
