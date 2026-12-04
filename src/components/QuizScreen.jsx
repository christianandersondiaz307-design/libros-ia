import { useEffect, useMemo, useRef, useState } from 'react'

const SCALE_LABELS = { 1: 'Nada', 2: 'Poco', 3: 'Regular', 4: 'Bastante', 5: 'Mucho' }

export default function QuizScreen({ topic, questions, answers, setAnswers, onFinish }) {
  const [index, setIndex] = useState(() => {
    // Retomar en la primera pregunta sin respuesta
    const firstUnanswered = questions.findIndex((q) => answers[q.id] == null || answers[q.id] === '')
    return firstUnanswered === -1 ? 0 : firstUnanswered
  })

  const total = questions.length
  const q = questions[index]
  const scrollRef = useRef(null)

  const answeredCount = useMemo(
    () => questions.filter((q2) => answers[q2.id] != null && answers[q2.id] !== '').length,
    [questions, answers]
  )

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [index])

  const value = answers[q.id]
  const isAnswered = value != null && value !== ''

  function setAnswer(v) {
    setAnswers((prev) => ({ ...prev, [q.id]: v }))
  }

  function next() {
    if (index < total - 1) setIndex(index + 1)
    else onFinish()
  }

  function prev() {
    if (index > 0) setIndex(index - 1)
  }

  const progress = ((index + (isAnswered ? 1 : 0)) / total) * 100
  const isLast = index === total - 1

  return (
    <div className="quiz" ref={scrollRef}>
      <div className="quiz-head">
        <div>
          <span className="quiz-topic">Tema: {topic}</span>
          <span className="quiz-counter">
            Pregunta {index + 1} de {total}
          </span>
        </div>
        <div className="quiz-progress">
          <div className="quiz-progress-bar" style={{ width: `${progress}%` }} />
        </div>
        <div className="quiz-answered">{answeredCount} respondidas</div>
      </div>

      <div className="panel question-card" key={q.id}>
        <div className={`q-type q-type-${q.type}`}>
          {q.type === 'choice' ? 'Elige una opción' : q.type === 'scale' ? 'Del 1 al 5' : 'Respuesta abierta'}
        </div>

        <h2 className="question-text">{q.question}</h2>

        {q.type === 'choice' && (
          <div className="options">
            {q.options.map((opt) => (
              <button
                key={opt}
                type="button"
                className={`option ${value === opt ? 'selected' : ''}`}
                onClick={() => {
                  setAnswer(opt)
                  setTimeout(next, 260)
                }}
              >
                <span className="option-radio" />
                {opt}
              </button>
            ))}
          </div>
        )}

        {q.type === 'scale' && (
          <div className="scale">
            <div className="scale-row">
              {Array.from({ length: 5 }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`scale-btn ${value === n ? 'selected' : ''}`}
                  onClick={() => {
                    setAnswer(n)
                    setTimeout(next, 260)
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="scale-legend">
              <span>{q.labels?.[1] || SCALE_LABELS[1]}</span>
              <span>{q.labels?.[5] || SCALE_LABELS[5]}</span>
            </div>
          </div>
        )}

        {q.type === 'text' && (
          <textarea
            className="text-answer"
            rows={5}
            value={value || ''}
            placeholder={q.placeholder}
            onChange={(e) => setAnswer(e.target.value)}
          />
        )}

        <div className="question-nav">
          <button className="ghost-btn" onClick={prev} disabled={index === 0}>
            ← Atrás
          </button>

          <div className="question-nav-right">
            {!isAnswered && (
              <button className="link-btn" onClick={next}>
                {isLast ? 'Omitir y ver resultados' : 'Omitir'}
              </button>
            )}
            <button className="primary-btn" onClick={next} disabled={!isAnswered && q.type !== 'text'}>
              {isLast ? 'Ver mis libros 📚' : 'Siguiente →'}
            </button>
          </div>
        </div>
      </div>

      <div className="dots">
        {questions.map((dq, i) => (
          <button
            key={dq.id}
            type="button"
            aria-label={`Ir a la pregunta ${i + 1}`}
            className={`dot ${
              i === index ? 'current' : answers[dq.id] != null && answers[dq.id] !== '' ? 'done' : ''
            }`}
            onClick={() => setIndex(i)}
          />
        ))}
      </div>
    </div>
  )
}
