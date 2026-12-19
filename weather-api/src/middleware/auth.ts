import type { NextFunction, Request, Response } from 'express'
import { ForbiddenError, UnauthenticatedError } from '../errors/errors'
import { getUserByToken } from '../services/auth.service'

/**
 * Authentication: who are you? Reads the header `Authorization: Bearer <access token>`.
 * Requests without a token may continue as anonymous, because reading cities is public.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const token = req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1]
  if (token) req.user = getUserByToken(token)
  next()
}

/** Authorization: are you allowed to do this? */
export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) throw new UnauthenticatedError('Authentication credentials were not provided.')
  if (!req.user.isAdmin) throw new ForbiddenError('Only an admin can perform this operation.')
  next()
}
