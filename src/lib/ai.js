// Conexión con Pollinations.ai — IA gratuita, sin API key, con CORS abierto.

const ENDPOINT = 'https://text.pollinations.ai/'
const MODEL = 'openai' // alias de "openai-fast" (tier anónimo = gratis)
const MAX_TRIES = 4

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const id = setTimeout(resolve, ms)
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(id)
        reject(new DOMException('Aborted', 'AbortError'))
      },
      { once: true }
    )
  })
}

/** Si la API devuelve límite de uso gratuito, extrae los segundos de espera. */
function retrySeconds(bodyText) {
  const m = bodyText.match(/retry after (\d+)s/i)
  if (m) return Number(m[1]) + 2
  return 47 // límite conocido: 1 respuesta cada 45 s
}

/**
 * Llamada base al modelo. Devuelve el texto crudo.
 * Si la API gratis limita por IP (HTTP 402), espera el tiempo indicado y reintenta solo.
 */
async function chat(messages, { jsonMode = true, signal } = {}) {
  const body = { model: MODEL, messages, jsonMode }
  let lastDetail = ''

  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    })

    if (res.ok) return await res.text()

    const detail = await res.text().catch(() => '')
    lastDetail = detail.slice(0, 200)

    // Límite gratuito por IP: esperar y reintentar automáticamente
    if (res.status === 402 || /FREE_LIMIT/i.test(detail)) {
      const wait = Math.min(retrySeconds(detail), 60) * 1000
      await sleep(wait, signal)
      continue
    }

    // Error transitorio del servidor: espera corta y reintenta
    if (res.status >= 500) {
      await sleep(2500, signal)
      continue
    }

    throw new Error(`La IA respondió con error ${res.status}. ${lastDetail}`)
  }

  throw new Error(
    'La API gratuita está saturada en este momento (límite de 1 respuesta cada 45 s por IP). Espera un minute y pulsa Reintentar.'
  )
}

/** Extrae el primer JSON válido de una respuesta (por si el modelo añade texto o ```json). */
export function extractJSON(text) {
  if (!text) throw new Error('Respuesta vacía de la IA.')

  let raw = text.trim()

  // Quitar bloques de código
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fence) raw = fence[1].trim()

  try {
    return JSON.parse(raw)
  } catch {
    // Buscar el primer objeto o array equilibrado
    const start = raw.search(/[{[]/)
    if (start === -1) throw new Error('La IA no devolvió JSON.')

    const open = raw[start]
    const close = open === '{' ? '}' : ']'
    let depth = 0
    let inString = false
    let escaped = false

    for (let i = start; i < raw.length; i++) {
      const ch = raw[i]
      if (inString) {
        if (escaped) escaped = false
        else if (ch === '\\') escaped = true
        else if (ch === '"') inString = false
        continue
      }
      if (ch === '"') inString = true
      else if (ch === open) depth++
      else if (ch === close) {
        depth--
        if (depth === 0) {
          return JSON.parse(raw.slice(start, i + 1))
        }
      }
    }
    throw new Error('JSON incompleto en la respuesta de la IA.')
  }
}

/** Reintenta la llamada si el modelo devuelve JSON inválido. */
async function chatJSON(messages, opts = {}) {
  let lastError
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const text = await chat(messages, opts)
      return extractJSON(text)
    } catch (err) {
      if (err.name === 'AbortError') throw err
      lastError = err
      await new Promise((r) => setTimeout(r, 1200))
    }
  }
  throw lastError
}

/* ------------------------- Generación de preguntas ------------------------- */

export async function generateQuestions(topic, count, signal) {
  const prompt = `Eres un coach de diagnóstico. El usuario quiere mejorar en este tema: "${topic}".

Tu tarea: crear EXACTAMENTE ${count} preguntas para entender bien su situación real, de modo que después puedas recomendarle los libros que de verdad le servirán.

Requisitos:
- Mezcla tipos: "choice" (opción múltiple), "scale" (del 1 al 5) y "text" (abierta). Al menos 6 "choice", 2 "scale" y 1 "text".
- Ordena las preguntas: contexto general → situación actual → causa raíz → hábitos → objetivo deseado.
- Las opciones deben ser concretas y mutuamente excluyentes (3 a 5 opciones), en español natural y cercano.
- Nada de preguntas genéricas tipo "¿cómo te sientes?"; cada una debe aportar información útil para elegir libros.
- Devuelve solo el JSON, sin comentarios ni markdown.

Formato exacto:
{"questions":[{"id":1,"type":"choice","question":"...","options":["...","...","..."],"hint":"opcional"},{"id":2,"type":"scale","question":"...","labels":{"1":"peor","5":"mejor"}},{"id":3,"type":"text","question":"...","placeholder":"Escribe libremente..."}]}`

  const data = await chatJSON(
    [
      { role: 'system', content: 'Respondes siempre en español y SOLO con JSON válido.' },
      { role: 'user', content: prompt },
    ],
    { signal }
  )

  const list = Array.isArray(data) ? data : data.questions
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('No se pudieron generar preguntas. Prueba con otro tema.')
  }

  return list
    .slice(0, count)
    .map((q, i) => ({
      id: i + 1,
      type: ['choice', 'scale', 'text'].includes(q.type) ? q.type : 'choice',
      question: String(q.question || '').trim(),
      options: Array.isArray(q.options) && q.options.length ? q.options.map(String) : [],
      labels: q.labels && typeof q.labels === 'object' ? q.labels : null,
      placeholder: q.placeholder ? String(q.placeholder) : 'Escribe tu respuesta...',
    }))
    .filter((q) => q.question)
}

/* ------------------------ Generación de recomendación ---------------------- */

export async function generateResults(topic, questions, answers, signal) {
  const transcript = questions
    .map((q) => {
      const a = answers[q.id]
      const label =
        q.type === 'choice'
          ? a ?? '(sin respuesta)'
          : q.type === 'scale'
            ? a != null
              ? `${a}/5`
              : '(sin respuesta)'
            : a && a.trim()
              ? a.trim()
              : '(sin respuesta)'
      return `${q.id}. ${q.question}\n   → ${label}`
    })
    .join('\n')

  const prompt = `Eres un bibliotecario experto y lector implacable. Un usuario necesita ayuda con: "${topic}".

Estas son sus respuestas al diagnóstico:

${transcript}

Basándote SOLO en eso, recomiéndale de 5 a 7 libros que ataquen de verdad SU problema concreto.

Reglas estrictas:
- Libros REALES, publicados, con autor y año correctos. Prohibido inventar títulos ni autores.
- Prioriza libros con edición en español (o clásicos universalmente traducidos).
- Ordena de más a menos urgente para SU caso: el libro 1 debe ser el que debería empezar mañana.
- "por_que" debe personalizarse citando algo concreto de sus respuestas, no una sinopsis genérica.
- "mejor_para" son 2 a 4 etiquetas cortas (ej: "hábitos", "ansiedad laboral", "empezar desde cero").
- El diagnóstico resume en 2-3 frases qué patrón detectaste en sus respuestas.
- Devuelve solo el JSON, sin markdown ni comentarios.

Formato exacto:
{"diagnosis":{"resumen":"...","nivel":"...","puntos_clave":["...","..."]},"books":[{"rank":1,"title":"Título exacto en español","original":"Título original en su idioma de publicación (o cadena vacía)","author":"Autor","year":2018,"por_que":"...","mejor_para":["..."],"tipo":"práctico"}]}

Valores válidos para "tipo": "práctico", "teórico", "historia", "ejercicio", "ensayo", "referencia".`

  const data = await chatJSON(
    [
      { role: 'system', content: 'Respondes en español y SOLO con JSON válido. Nunca inventas libros.' },
      { role: 'user', content: prompt },
    ],
    { signal }
  )

  const books = Array.isArray(data?.books) ? data.books : []
  if (books.length === 0) throw new Error('No se pudieron generar recomendaciones.')

  return {
    diagnosis: {
      resumen: String(data?.diagnosis?.resumen || 'Análisis completado.'),
      nivel: String(data?.diagnosis?.nivel || 'Intermedio'),
      puntos_clave: Array.isArray(data?.diagnosis?.puntos_clave)
        ? data.diagnosis.puntos_clave.map(String)
        : [],
    },
    books: books.slice(0, 7).map((b, i) => ({
      rank: i + 1,
      title: String(b.title || '').trim(),
      original: String(b.original || '').trim(),
      author: String(b.author || '').trim(),
      year: b.year ? Number(b.year) : null,
      por_que: String(b.por_que || '').trim(),
      mejor_para: Array.isArray(b.mejor_para) ? b.mejor_para.map(String).slice(0, 4) : [],
      tipo: String(b.tipo || 'referencia'),
    })),
  }
}
