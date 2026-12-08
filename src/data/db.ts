// Base de datos local (IndexedDB vía Dexie). Los datos viven solo en este teléfono.
// Si cambias el esquema: sube la versión y escribe la migración; nunca borres datos.
import Dexie, { type EntityTable } from 'dexie'
import type { Pago, Socio } from '../domain/fechas'
import type { Respaldo } from '../domain/respaldo'

export const db = new Dexie('gym-pagos') as Dexie & {
  socios: EntityTable<Socio, 'id'>
  pagos: EntityTable<Pago, 'id'>
}
db.version(1).stores({ socios: '++id, nombre', pagos: '++id, socioId' })

export const agregarSocio = (s: Socio) => db.socios.add(s) as Promise<number>
export const marcarRecordado = (id: number, fecha: string) => db.socios.update(id, { recordado: fecha })
export const editarSocio =(id: number, s: Pick<Socio, 'nombre' | 'telefono'>) => db.socios.update(id, s)

/** Borra el socio y todos sus pagos (todo o nada). */
export const borrarSocio = (id: number) =>
  db.transaction('rw', db.socios, db.pagos, async () => {
    await db.pagos.where('socioId').equals(id).delete()
    await db.socios.delete(id)
  })

/** Crea el pago, o lo reemplaza si trae id (edición). */
export const guardarPago = (p: Pago) => db.pagos.put(p)
export const borrarPago = (id: number) => db.pagos.delete(id)

export async function leerTodo() {
  return db.transaction('r', db.socios, db.pagos, async () => ({ socios: await db.socios.toArray(), pagos: await db.pagos.toArray() }))
}

/** Reemplaza todo por el contenido de una copia ya validada. Si algo falla, no se pierde nada. */
export const importar = (r: Respaldo) =>
  db.transaction('rw', db.socios, db.pagos, async () => {
    await db.socios.clear()
    await db.pagos.clear()
    await db.socios.bulkPut(r.socios)
    await db.pagos.bulkPut(r.pagos)
  })
