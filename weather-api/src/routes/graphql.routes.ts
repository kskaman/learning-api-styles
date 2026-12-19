import { Router } from 'express'
import { IS_PRODUCTION } from '../config'
import { handleGraphQL } from '../graphql/handler'
import { methodNotAllowed } from '../middleware/errors'

export const graphqlRoutes = Router()

// One address for everything. What you want is in the body.
graphqlRoutes.route('/graphql').post(handleGraphQL).all(methodNotAllowed('POST'))

// A page in the browser for writing queries
if (!IS_PRODUCTION) {
  graphqlRoutes.get('/graphiql', (_req, res) => {
    res.sendFile('graphiql.html', { root: `${import.meta.dirname}/../graphql` })
  })
}
