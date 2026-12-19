import type { NextFunction, Request, Response } from 'express'
import { API_VERSIONS, DEFAULT_API_VERSION } from '../config'
import { NotFoundError } from '../errors/errors'

/**
 * The version is a query parameter, for example ?version=v1. As in the book, v2 is allowed
 * but still returns the same as v1. Once it differs, it would get its own serializer.
 */
export function checkApiVersion(req: Request, _res: Response, next: NextFunction) {
  const version = req.query.version ?? DEFAULT_API_VERSION
  if (!API_VERSIONS.includes(String(version))) throw new NotFoundError('Invalid version in query parameter.')
  next()
}
