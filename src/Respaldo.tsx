// Copia de seguridad: exportar e importar todos los socios y pagos en un archivo.
import { useState, type ChangeEvent } from 'react'
import { importar, leerTodo } from './data/db'
import { diasEntre, hoy } from './domain/fechas'
import { crearRespaldo, nombreArchivo, validarRespaldo } from './domain/respaldo'
import { Cabecera, fechaCorta } from './ui'

const CLAVE = 'ultimaCopia'
/** Días sin copia a partir de los cuales se muestra el aviso en el inicio. */
const DIAS_ENTRE_COPIAS = 7

// shortcut: la fecha de la última copia va en localStorage (solo sirve para el aviso); si se borra, solo reaparece el aviso.
function ultimaCopia(): string | null {
  try { return localStorage.getItem(CLAVE) } catch { return null }
}
function marcarCopia() {
  try { localStorage.setItem(CLAVE, hoy()) } catch { /* sin almacenamiento: solo se pierde el aviso */ }
}

export function necesitaCopia(cantidadPagos: number): boolean {
  if (cantidadPagos === 0) return false
  const u = ultimaCopia()
  return !u || diasEntre(u, hoy()) >= DIAS_ENTRE_COPIAS
}

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

export function Respaldo() {
  const [mensaje, setMensaje] = useState<string | null>(null)
  const u = ultimaCopia()

  async function exportar() {
    const { socios, pagos } = await leerTodo()
    const nombre = nombreArchivo(hoy())
    const archivo = new File([JSON.stringify(crearRespaldo(socios, pagos))], nombre, { type: 'application/json' })
    // En el celular: compartir directo a WhatsApp, correo o Drive. Si no se puede, descargar.
    if (navigator.canShare?.({ files: [archivo] })) {
      try {
        await navigator.share({ files: [archivo], title: 'Copia de pagos del gym' })
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
        descargar(archivo)
      }
    } else descargar(archivo)
    marcarCopia()
    setMensaje(`Copia lista: ${plural(socios.length, 'socio', 'socios')} y ${plural(pagos.length, 'pago', 'pagos')}.`)
  }

  async function elegirArchivo(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0]
    e.target.value = ''
    if (!archivo) return
    let json: unknown
    try {
      json = JSON.parse(await archivo.text())
    } catch {
      return setMensaje('No se pudo leer el archivo. ¿Es una copia de esta app?')
    }
    const r = validarRespaldo(json)
    if (!r.ok) return setMensaje(r.error)
    const actual = await leerTodo()
    const ok = confirm(
      `La copia tiene ${plural(r.respaldo.socios.length, 'socio', 'socios')} y ${plural(r.respaldo.pagos.length, 'pago', 'pagos')}.\n\n` +
      `Va a REEMPLAZAR lo que hay ahora en este teléfono (${plural(actual.socios.length, 'socio', 'socios')} y ${plural(actual.pagos.length, 'pago', 'pagos')}). ¿Continuar?`,
    )
    if (!ok) return
    await importar(r.respaldo)
    marcarCopia()
    setMensaje('Datos recuperados de la copia.')
  }

  return (
    <main className="mx-auto flex max-w-lg flex-col gap-4 p-4">
      <Cabecera titulo="Copia de seguridad" />
      <section className="panel flex flex-col gap-3 p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-semibold">Guardar una copia</h2>
          <p className="text-sm text-tenue">Última: {u ? fechaCorta(u) : 'nunca'}</p>
        </div>
        <p className="text-tenue">
          Los datos viven solo en este teléfono. Haz una copia cada semana y guárdala fuera de él: en tu correo, en Drive o en un
          chat de WhatsApp contigo mismo.
        </p>
        <p className="text-sm text-tenue">El archivo tiene nombres y teléfonos de los socios. No lo compartas con otras personas.</p>
        <button onClick={exportar} className="boton">Exportar copia</button>
      </section>
      <section className="panel flex flex-col gap-3 p-5">
        <h2 className="font-semibold">Recuperar desde una copia</h2>
        <p className="text-tenue">Para un teléfono nuevo: instala la app y elige el último archivo que guardaste. Reemplaza lo que haya en este teléfono.</p>
        <label className="boton-secundario cursor-pointer focus-within:outline-3 focus-within:outline-tinta">
          Importar copia
          <input type="file" accept=".json,application/json" onChange={elegirArchivo} className="sr-only" />
        </label>
      </section>
      {mensaje && <p className="panel p-4 text-sm font-medium" role="status">{mensaje}</p>}
    </main>
  )
}

function descargar(archivo: File) {
  const url = URL.createObjectURL(archivo)
  const a = document.createElement('a')
  a.href = url
  a.download = archivo.name
  a.click()
  // Se libera después: algunos navegadores móviles leen el enlace de forma asíncrona
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
