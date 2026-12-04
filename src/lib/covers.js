// Portadas reales desde Open Library (gratis, sin key, con CORS abierto).

const cache = new Map()

const clean = (s) => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim()

async function searchCover(query) {
  const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&fields=title,cover_i&limit=5`
  const res = await fetch(url)
  if (!res.ok) return null
  const data = await res.json()
  const docs = (data?.docs || []).filter((d) => d.cover_i && d.title)
  return { docs, numFound: data?.numFound ?? docs.length }
}

/** Elige el documento cuyo título más se parece al buscado, ignorando ediciones de "resumen". */
function pickBest(docs, wanted, numFound) {
  const target = clean(wanted)
  const isSpam = (t) => /\bresumen de\b/i.test(t)

  const scored = docs
    .filter((d) => !isSpam(d.title))
    .map((d) => {
      const t = clean(d.title)
      let score = 0
      if (t === target) score = 3
      else if (t.includes(target) || target.includes(t)) score = 2
      else if (target.split(' ').some((w) => w.length > 4 && t.includes(w))) score = 1
      return { d, score }
    })
    .sort((a, b) => b.score - a.score)

  if (scored[0]?.score > 0) return scored[0].d
  // Pocas coincidencias: nos fiamos del primer resultado (ej. edición en otro idioma)
  if (numFound <= 5 && scored.length > 0) return scored[0].d
  return null
}

/**
 * Busca la portada de un libro. Devuelve la URL o null.
 * Prueba título completo → título original → título principal (antes de ":") → solo título.
 */
export async function findCover(title, author = '', original = '') {
  const key = `${title} ${author}`.toLowerCase().trim()
  if (cache.has(key)) return cache.get(key)

  const main = title.split(':')[0].trim() || title
  const attempts = [
    `${title} ${author}`.trim(),
    original ? `${original} ${author}`.trim() : '',
    `${main} ${author}`.trim(),
    `${author} ${main}`.trim(),
    original || main,
    title,
  ].filter(Boolean)

  let cover = null
  try {
    for (const q of attempts) {
      const found = await searchCover(q)
      if (!found?.docs.length) continue
      const best =
        pickBest(found.docs, main, found.numFound) ||
        pickBest(found.docs, original || title, found.numFound)
      if (best) {
        cover = `https://covers.openlibrary.org/b/id/${best.cover_i}-L.jpg`
        break
      }
    }
  } catch {
    cover = null
  }

  cache.set(key, cover)
  return cover
}

/** Enlaces de búsqueda para cada libro. */
export function bookLinks(title, author = '') {
  const q = encodeURIComponent([title, author].filter(Boolean).join(' '))
  const main = encodeURIComponent(title.split(':')[0].trim())
  return {
    googleBooks: `https://www.google.com/search?tbm=bks&q=${q}`,
    openLibrary: `https://openlibrary.org/search?q=${q}`,
    amazon: `https://www.amazon.es/s?k=${main}`,
  }
}
