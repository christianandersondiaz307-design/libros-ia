import { useEffect, useState } from 'react'
import { bookLinks, findCover } from '../lib/covers.js'

function BookCard({ book }) {
  const [cover, setCover] = useState(null)
  const [coverOk, setCoverOk] = useState(true)
  const links = bookLinks(book.title, book.author)

  useEffect(() => {
    let alive = true
    findCover(book.title, book.author, book.original).then((url) => alive && setCover(url))
    return () => {
      alive = false
    }
  }, [book.title, book.author, book.original])

  return (
    <article className="book-card">
      <div className="book-rank">{book.rank}</div>

      <div className="book-cover">
        {cover && coverOk ? (
          <img src={cover} alt={`Portada de ${book.title}`} loading="lazy" onError={() => setCoverOk(false)} />
        ) : (
          <div className="cover-fallback">
            <span>📕</span>
          </div>
        )}
      </div>

      <div className="book-body">
        <h3 className="book-title">{book.title}</h3>
        <p className="book-author">
          {book.author}
          {book.year ? <span className="book-year"> · {book.year}</span> : null}
        </p>

        <p className="book-why">{book.por_que}</p>

        <div className="book-tags">
          <span className={`tag tag-${book.tipo}`}>{book.tipo}</span>
          {book.mejor_para.map((t) => (
            <span key={t} className="tag">
              {t}
            </span>
          ))}
        </div>

        <div className="book-links">
          <a href={links.googleBooks} target="_blank" rel="noreferrer">
            Ver en Google Books
          </a>
          <a href={links.amazon} target="_blank" rel="noreferrer">
            Buscar precio
          </a>
          <a href={links.openLibrary} target="_blank" rel="noreferrer">
            Open Library
          </a>
        </div>
      </div>
    </article>
  )
}

export default function ResultsScreen({ topic, questions, answers, results, onRestart }) {
  const [showAnswers, setShowAnswers] = useState(false)
  const { diagnosis, books } = results

  return (
    <div className="results">
      <section className="panel diagnosis">
        <div className="diagnosis-head">
          <span className="hero-badge">Tu diagnóstico</span>
          <span className="level-pill">Nivel: {diagnosis.nivel}</span>
        </div>
        <p className="diagnosis-summary">{diagnosis.resumen}</p>

        {diagnosis.puntos_clave.length > 0 && (
          <ul className="key-points">
            {diagnosis.puntos_clave.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="books">
        <div className="books-head">
          <h2>
            Tus {books.length} libros para <em>{topic}</em>
          </h2>
          <p className="muted">Ordenados del más urgente al complementario, según tus respuestas.</p>
        </div>

        {books.map((b) => (
          <BookCard key={`${b.rank}-${b.title}`} book={b} />
        ))}
      </section>

      <section className="panel path">
        <h3>🗺️ Ruta de lectura sugerida</h3>
        <ol className="path-list">
          {books.map((b) => (
            <li key={b.rank}>
              <strong>{b.title}</strong>
              <span className="muted"> — {b.author}</span>
            </li>
          ))}
        </ol>
        <p className="muted small">
          Empieza por el 1 y solo pasa al 2 cuando hayas aplicado lo esencial del anterior.
        </p>
      </section>

      <section className="answers-box">
        <button className="ghost-btn" onClick={() => setShowAnswers((s) => !s)}>
          {showAnswers ? 'Ocultar mis respuestas' : `Ver mis ${questions.length} respuestas`}
        </button>
        {showAnswers && (
          <ul className="answers-list">
            {questions.map((q) => {
              const a = answers[q.id]
              const shown =
                a == null || a === ''
                  ? '(omitida)'
                  : q.type === 'scale'
                    ? `${a} / 5`
                    : String(a)
              return (
                <li key={q.id}>
                  <span className="answers-q">{q.question}</span>
                  <span className="answers-a">{shown}</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <div className="results-actions">
        <button className="primary-btn" onClick={onRestart}>
          Probar con otro tema
        </button>
      </div>
    </div>
  )
}
