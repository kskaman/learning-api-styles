import { readFileSync } from 'node:fs'
import type { Request, Response } from 'express'
import {
  buildSchema,
  execute,
  GraphQLError,
  NoSchemaIntrospectionCustomRule,
  parse,
  specifiedRules,
  validate,
  type DocumentNode,
} from 'graphql'
import { z } from 'zod'
import { IS_PRODUCTION } from '../config'
import { getStatus } from '../middleware/errors'
import { validate as validateBody } from '../validation/validate'
import { createContext } from './context'
import { limitDepth, MAX_TOKENS } from './limits'
import { resolvers } from './resolvers'

const schema = buildSchema(readFileSync(`${import.meta.dirname}/schema.graphql`, 'utf8'))

// Strangers don't need to know our whole schema, but it's useful while developing.
const rules = [...specifiedRules, limitDepth, ...(IS_PRODUCTION ? [NoSchemaIntrospectionCustomRule] : [])]

const bodySchema = z.object({
  query: z.string(),
  variables: z.record(z.string(), z.unknown()).nullish(),
  operationName: z.string().nullish(),
})

export async function handleGraphQL(req: Request, res: Response) {
  const { query, variables, operationName } = validateBody(bodySchema, req.body)

  // 1. Is it GraphQL?
  let document: DocumentNode
  try {
    document = parse(query, { maxTokens: MAX_TOKENS })
  } catch (error) {
    res.status(400).json({ errors: [error] })
    return
  }

  // 2. Does it match the schema? So far, not a single resolver has run.
  const errors = validate(schema, document, rules)
  if (errors.length) {
    res.status(400).json({ errors })
    return
  }

  // 3. Run it. From here on the status is 200, even if some of the fields fail.
  // Only if it couldn't start, because a variable is wrong, there is no data at all.
  const result = await execute({
    schema,
    document,
    rootValue: resolvers,
    contextValue: createContext(req),
    variableValues: variables,
    operationName,
  })
  res.status('data' in result ? 200 : 400).json({ ...result, errors: result.errors?.map(formatError) })
}

const CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  412: 'ALREADY_DELETED',
}

/** There is no status code for a single field, so we put a code into the error. */
function formatError(error: GraphQLError) {
  const { originalError, path, locations } = error
  // An error of GraphQL itself, for example because a variable is missing
  if (!originalError || originalError instanceof GraphQLError) return error

  const code = CODES[getStatus(originalError)]
  if (!code) console.error(originalError) // for us, and not for the client
  return {
    message: code ? error.message : 'Internal server error.',
    path,
    locations,
    extensions: { code: code ?? 'INTERNAL_SERVER_ERROR' },
  }
}
