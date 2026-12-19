import express from 'express'
import { checkApiVersion } from './middleware/apiVersion'
import { authenticate } from './middleware/auth'
import { errorHandler, routeNotFound } from './middleware/errors'
import { limitAnonymous } from './middleware/rateLimit'
import { authRoutes } from './routes/auth.routes'
import { cityRoutes } from './routes/city.routes'
import { docsRoutes } from './routes/docs.routes'
import { graphqlRoutes } from './routes/graphql.routes'

export const app = express()

// A request goes through this list from top to bottom, until something sends a response.
app.use('/api/docs/v1', docsRoutes)

app.use('/api', checkApiVersion)
app.use('/api', express.json())

// Before authenticate, so that an expired token doesn't stop a client from getting a new one.
app.use('/api/jwt', limitAnonymous, authRoutes)

// authenticate comes first, because the rate limit doesn't apply to known users.
app.use('/api/cities', authenticate, limitAnonymous, cityRoutes)

// GraphQL checks the token itself, and only for the fields that need it.
app.use('/graphql', limitAnonymous, express.json())
app.use(graphqlRoutes)

app.use(routeNotFound)
app.use(errorHandler)
