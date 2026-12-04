# 📚 LibrosIA

Web que te hace **de 10 a 20 preguntas** sobre el tema que elijas y, con tus respuestas, te recomienda
**los mejores libros para tu problema**, ordenados por urgencia.

🔗 **En vivo:** https://christianandersondiaz307-design.github.io/libros-ia/

## Cómo funciona

1. **Describe tu tema** (ej. *«me cuesta concentrarme y pierdo el tiempo en el móvil»*) y elige cuántas
   preguntas quieres: 10, 15 o 20.
2. **La IA genera un test personalizado** con tres tipos de pregunta: opción múltiple, escala del 1 al 5
   y respuesta abierta.
3. **Responde** — puedes avanzar, retroceder, saltarte preguntas y navegar con los puntos de abajo.
4. **Recibe tu diagnóstico** más 5–7 libros reales con autor, año, portada, etiquetas, por qué te sirve
   *a ti* (citando tus respuestas) y enlaces a Google Books, precio y Open Library.

El progreso se guarda en `localStorage`: si recargas la página no pierdes nada.

## Stack

| Parte | Qué usa | Coste |
|---|---|---|
| Frontend | React 18 + Vite | gratis |
| Preguntas y recomendaciones | [Pollinations.ai](https://pollinations.ai) (modelo `openai`) | gratis, sin API key |
| Portadas de los libros | [Open Library](https://openlibrary.org/developers/api) | gratis, sin key |
| Hosting | GitHub Pages | gratis |

Todo es estático: **no hay backend ni secretos en el código**.

## Ejecutar en local

```bash
npm install
npm run dev        # http://localhost:5173
```

Vista previa con datos de ejemplo (sin gastar la API): `http://localhost:5173/demo.html`

## Construir y publicar

```bash
npm run build      # genera ./dist
```

El sitio publicado en GitHub Pages se sirve de la rama `gh-pages`:

- `main` → código fuente
- `gh-pages` → contenido de `dist/`

## Estructura

```
src/
  App.jsx                 máquina de estados: tema → test → resultados
  components/
    TopicScreen.jsx       entrada del tema y número de preguntas
    QuizScreen.jsx        cuestionario una pregunta por pantalla
    ResultsScreen.jsx     diagnóstico, libros, ruta de lectura y respuestas
    Loader.jsx            pantallas de espera
  lib/
    ai.js                 llamadas a Pollinations + parsing de JSON robusto
    covers.js             portadas y enlaces de Open Library
    store.js              guardado en localStorage
```

## Limitaciones conocidas

- La API gratuita de Pollinations limita a **1 respuesta cada 45 segundos por IP**; la app espera ese
  tiempo automáticamente y reintenta (de ahí que la carga pueda tardar hasta ~90 s).
- Las portadas dependen de que Open Library tenga la edición; si no, se muestra un icono de libro.
