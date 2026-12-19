import { fileURLToPath } from 'node:url'
import { Router } from 'express'
import swaggerUi from 'swagger-ui-express'

const OPENAPI_FILE = fileURLToPath(new URL('../../docs/openapi.yaml', import.meta.url))

export const docsRoutes = Router()

// The OpenAPI document describes the API for programs, and Swagger UI turns it into a page for people.
docsRoutes.get('/schema', (_req, res) => {
  res.type('yaml').sendFile(OPENAPI_FILE)
})
docsRoutes.use(
  '/',
  swaggerUi.serve,
  swaggerUi.setup(undefined, { swaggerOptions: { url: '/api/docs/v1/schema' }, customSiteTitle: 'Weather API' }),
)
