import { useEffect, useState } from 'react'
import TopicScreen from './components/TopicScreen.jsx'
import QuizScreen from './components/QuizScreen.jsx'
import ResultsScreen from './components/ResultsScreen.jsx'
import Loader from './components/Loader.jsx'
import { generateQuestions, generateResults } from './lib/ai.js'
import { clearState, loadState, saveState } from './lib/store.js'

const DEFAULT_COUNT = 15

export default function App() {
  const [stage, setStage] = useState('topic') // topic | questions | quiz | results | error
  const [topic, setTopic] = useState('')
  const [count, setCount] = useState(DEFAULT_COUNT)
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [results, setResults] = useState(null)
  const [error, setError] = useState('')
  const [failedStage, setFailedStage] = useState('')
  const [attempt, setAttempt] = useState(0)

  // Restaurar sesión previa
  useEffect(() => {
    const saved = loadState()
    if (saved?.topic && saved?.questions?.length) {
      setTopic(saved.topic)
      setCount(saved.count || DEFAULT_COUNT)
      setQuestions(saved.questions)
      setAnswers(saved.answers || {})
      setResults(saved.results || null)
      setStage(saved.results ? 'results' : 'quiz')
    }
  }, [])

  useEffect(() => {
    if (stage === 'topic') return
    saveState({ topic, count, questions, answers, results })
  }, [stage, topic, count, questions, answers, results])

  // Generar preguntas
  useEffect(() => {
    if (stage !== 'questions') return
    const ctrl = new AbortController()
    generateQuestions(topic, count, ctrl.signal)
      .then((qs) => {
        setQuestions(qs)
        setAnswers({})
        setStage('quiz')
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        setFailedStage('questions')
        setError(err.message)
        setStage('error')
      })
    return () => ctrl.abort()
  }, [stage, topic, count])

  // Generar recomendaciones
  useEffect(() => {
    if (stage !== 'results-pending') return
    const ctrl = new AbortController()
    generateResults(topic, questions, answers, ctrl.signal)
      .then((res) => {
        setResults(res)
        setStage('results')
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        setFailedStage('results-pending')
        setError(err.message)
        setStage('error')
      })
    return () => ctrl.abort()
  }, [stage, topic, questions, answers])

  function startOver() {
    clearState()
    setTopic('')
    setCount(DEFAULT_COUNT)
    setQuestions([])
    setAnswers({})
    setResults(null)
    setError('')
    setStage('topic')
  }

  function retry() {
    setError('')
    setAttempt((a) => a + 1)
    setStage(failedStage === 'results-pending' && questions.length ? 'results-pending' : 'questions')
  }

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={startOver} title="Empezar de nuevo">
          <span className="brand-mark">📚</span>
          <span className="brand-name">
            Libros<span className="brand-accent">IA</span>
          </span>
        </button>
        {stage !== 'topic' && (
          <button className="ghost-btn" onClick={startOver}>
            Nuevo tema
          </button>
        )}
      </header>

      <main key={stage + attempt} className="stage">
        {stage === 'topic' && (
          <TopicScreen
            topic={topic}
            setTopic={setTopic}
            count={count}
            setCount={setCount}
            onStart={() => setStage('questions')}
          />
        )}

        {stage === 'questions' && (
          <Loader
            title="Preparando tu diagnóstico"
            messages={[
              `Analizando el tema: "${topic}"`,
              'Diseñando preguntas que sí aportan información...',
              'Mezclando contexto, causas y objetivos...',
              'Ajustando el test a tu caso concreto...',
            ]}
          />
        )}

        {stage === 'quiz' && questions.length > 0 && (
          <QuizScreen
            topic={topic}
            questions={questions}
            answers={answers}
            setAnswers={setAnswers}
            onFinish={() => setStage('results-pending')}
          />
        )}

        {stage === 'results-pending' && (
          <Loader
            title="Buscando tus libros"
            messages={[
              'Leyendo tus respuestas una por una...',
              'Cruzando tu problema con cientos de libros...',
              'Descartando los que no te servirían...',
              'Ordenando por urgencia para tu caso...',
            ]}
          />
        )}

        {stage === 'results' && results && (
          <ResultsScreen
            topic={topic}
            questions={questions}
            answers={answers}
            results={results}
            onRestart={startOver}
          />
        )}

        {stage === 'error' && (
          <div className="panel error-panel">
            <div className="error-icon">⚠️</div>
            <h2>Algo salió mal</h2>
            <p className="muted">{error}</p>
            <p className="muted small">
              Suele ser un problema temporal de la API gratuita. Puedes reintentar sin perder tus
              respuestas.
            </p>
            <div className="error-actions">
              <button className="primary-btn" onClick={retry}>
                Reintentar
              </button>
              <button className="ghost-btn" onClick={startOver}>
                Empezar de nuevo
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className="footer">
        <span>
          Preguntas y recomendaciones generadas con IA gratuita · Portadas de Open Library
        </span>
      </footer>
    </div>
  )
}
