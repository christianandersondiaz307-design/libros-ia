import { useState } from 'react'

const EXAMPLES = [
  'Ansiedad y estrés laboral',
  'Dejar de procrastinar',
  'Aprender inglés desde cero',
  'Ganar dinero con un negocio propio',
  'Dormir mejor',
  'Ser más productivo',
  'Superar una ruptura',
  'Mejorar mi autoestima',
]

const COUNT_OPTIONS = [
  { value: 10, label: '10 rápidas' },
  { value: 15, label: '15 equilibradas' },
  { value: 20, label: '20 a fondo' },
]

export default function TopicScreen({ topic, setTopic, count, setCount, onStart }) {
  const [local, setLocal] = useState(topic)
  const [error, setError] = useState('')

  function submit(value) {
    const t = (value ?? local).trim()
    if (t.length < 3) {
      setError('Escribe al menos 3 caracteres para que la IA entienda tu tema.')
      return
    }
    setError('')
    setTopic(t)
    onStart()
  }

  return (
    <div className="panel hero">
      <div className="hero-badge">Diagnóstico + recomendación de libros</div>
      <h1 className="hero-title">
        ¿Qué tema quieres <em>resolver</em>?
      </h1>
      <p className="hero-sub">
        Escribe tu problema o meta. La IA te hará entre 10 y 20 preguntas y, con tus respuestas,
        elegirá los libros que de verdad te van a servir.
      </p>

      <form
        className="topic-form"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <div className="topic-input-wrap">
          <input
            autoFocus
            className="topic-input"
            value={local}
            onChange={(e) => {
              setLocal(e.target.value)
              if (error) setError('')
            }}
            placeholder="Ej: me cuesta concentrarme y pierdo el tiempo en el móvil"
            aria-label="Tu tema"
          />
          <button className="primary-btn topic-go" type="submit">
            Empezar →
          </button>
        </div>
        {error && <p className="field-error">{error}</p>}
      </form>

      <div className="examples">
        <span className="examples-label">o prueba con:</span>
        <div className="chips">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              className="chip"
              onClick={() => {
                setLocal(ex)
                submit(ex)
              }}
            >
              {ex}
            </button>
          ))}
        </div>
      </div>

      <div className="count-picker">
        <span className="examples-label">¿Cuántas preguntas quieres?</span>
        <div className="segments">
          {COUNT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`segment ${count === opt.value ? 'active' : ''}`}
              onClick={() => setCount(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="how-it-works">
        <li>
          <span>1</span> Describe tu tema
        </li>
        <li>
          <span>2</span> Responde {count} preguntas
        </li>
        <li>
          <span>3</span> Recibe tus libros ordenados
        </li>
      </ul>
    </div>
  )
}
