import { useEffect, useState } from 'react'

export default function Loader({ title, messages }) {
  const [i, setI] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setI((n) => n + 1), 2400)
    return () => clearInterval(id)
  }, [])

  const message = messages[i % messages.length]

  return (
    <div className="panel loader-panel">
      <div className="book-loader" aria-hidden="true">
        <span>📖</span>
        <span>📘</span>
        <span>📙</span>
      </div>
      <h2>{title}</h2>
      <p className="loader-message" key={message}>
        {message}
      </p>
      <div className="progress-line">
        <div className="progress-line-bar" />
      </div>
      <p className="muted small">Puede tardar entre 10 y 90 segundos (la API gratuita limita a 1 llamada cada 45 s).</p>
    </div>
  )
}
