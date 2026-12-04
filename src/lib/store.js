/** Persistencia del progreso en localStorage para que no se pierda al recargar. */

const KEY = 'libros-ia-v1'

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* almacenamiento no disponible */
  }
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function clearState() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* nada que hacer */
  }
}
