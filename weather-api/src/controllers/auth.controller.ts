import type { Request, Response } from 'express'
import * as authService from '../services/auth.service'
import { loginSchema, refreshSchema, tokenSchema } from '../validation/auth.validation'
import { validate } from '../validation/validate'

export function obtainTokens(req: Request, res: Response) {
  const { username, password } = validate(loginSchema, req.body)
  res.json(authService.logIn(username, password))
}

export function refreshToken(req: Request, res: Response) {
  const { refresh } = validate(refreshSchema, req.body)
  res.json(authService.refreshAccessToken(refresh))
}

export function revokeToken(req: Request, res: Response) {
  const { refresh } = validate(refreshSchema, req.body)
  authService.revokeRefreshToken(refresh)
  res.json({})
}

export function verifyToken(req: Request, res: Response) {
  const { token } = validate(tokenSchema, req.body)
  authService.verifyToken(token)
  res.json({})
}
