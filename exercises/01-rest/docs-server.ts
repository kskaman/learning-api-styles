// One OpenAPI file, two different documentation pages. Open http://localhost:8080
import { fileURLToPath } from 'node:url'
import express from 'express'

const openapi = fileURLToPath(new URL('../../weather-api/docs/openapi.yaml', import.meta.url))
const app = express()

app.get('/openapi.yaml', (_req, res) => res.sendFile(openapi))

app.get('/', (_req, res) => {
  res.send('<h1>One contract, two pages</h1><a href="/swagger">Swagger UI</a> or <a href="/redoc">ReDoc</a>')
})

// Swagger UI: you can try out the requests.
app.get('/swagger', (_req, res) => {
  res.send(`<!doctype html>
<title>Swagger UI</title>
<link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css">
<div id="docs"></div>
<script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
<script>SwaggerUIBundle({ url: '/openapi.yaml', dom_id: '#docs' })</script>`)
})

// ReDoc: made for reading.
app.get('/redoc', (_req, res) => {
  res.send(`<!doctype html>
<title>ReDoc</title>
<redoc spec-url="/openapi.yaml"></redoc>
<script src="https://cdn.jsdelivr.net/npm/redoc@2/bundles/redoc.standalone.js"></script>`)
})

app.listen(8080, () => console.log('Open http://localhost:8080'))
