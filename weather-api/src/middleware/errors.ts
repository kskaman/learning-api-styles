import type { NextFunction, Request, Response } from 'express'
import {
  AlreadyDeletedError,
  ForbiddenError,
  NotFoundError,
  UnauthenticatedError,
  ValidationError,
} from '../errors/errors'

/** Runs when no route matched. By default, Express would answer with an HTML page. */
export function routeNotFound(req: Request, _res: Response) {
  throw new NotFoundError(`${req.method} ${req.originalUrl} not found.`)
}

/** The URL exists, but doesn't support this method. */
export function methodNotAllowed(...allowed: string[]) {
  return (req: Request, res: Response) => {
    res.set('Allow', allowed.join(', '))
    res.status(405).json({ errors: [`Method ${req.method} is not allowed.`] })
  }
}

/**
 * Every error thrown in the app ends up here, so all errors have the same format.
 * Express recognizes an error handler by its four parameters.
 */
export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ValidationError) {
    res.status(400).json({ errors: error.errors })
    return
  }

  const status = getStatus(error)
  if (status === 500) {
    // Log the details, but don't show them to the client.
    console.error(error)
    res.status(500).json({ errors: ['Internal server error.'] })
    return
  }
  if (status === 401) res.set('WWW-Authenticate', 'Bearer')
  res.status(status).json({ errors: [(error as Error).message] })
}

/** Which status code belongs to this error? GraphQL uses it too. */
export function getStatus(error: unknown): number {
  if (error instanceof ValidationError) return 400
  if (error instanceof UnauthenticatedError) return 401
  if (error instanceof ForbiddenError) return 403
  if (error instanceof NotFoundError) return 404
  if (error instanceof AlreadyDeletedError) return 412
  // Errors of Express itself, for example 400 for a body that isn't valid JSON.
  if (error instanceof Error && 'status' in error && 'expose' in error && error.expose) return Number(error.status)
  return 500
}
