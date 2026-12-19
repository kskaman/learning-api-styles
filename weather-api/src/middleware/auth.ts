import type { NextFunction, Request, Response } from 'express'
import { ForbiddenError, UnauthenticatedError } from '../errors/errors'
import { getUserByToken } from '../services/auth.service'
import type { User } from '../types/user'

/** Authentication: who are you? Reads the header `Authorization: Bearer <access token>`. */
export function getUser(req: Request): User | undefined {
  const token = req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1]
  return token ? getUserByToken(token) : undefined
}

/** Authorization: are you allowed to do this? */
export function checkAdmin(user: User | undefined) {
  if (!user) throw new UnauthenticatedError('Authentication credentials were not provided.')
  if (!user.isAdmin) throw new ForbiddenError('Only an admin can perform this operation.')
}

// The same two as middleware, for the REST API.

/** Requests without a token may continue as anonymous, because reading cities is public. */
export function authenticate(req: Request, _res: Response, next: NextFunction) {
  req.user = getUser(req)
  next()
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  checkAdmin(req.user)
  next()
}
