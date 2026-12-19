import { randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'
import { ACCESS_TOKEN_SECONDS, JWT_SECRET, REFRESH_TOKEN_SECONDS } from '../config'
import { users } from '../data/users'
import { UnauthenticatedError } from '../errors/errors'
import type { User } from '../types/user'
import { isPasswordCorrect } from './password'

type TokenType = 'access' | 'refresh'

interface Claims {
  id: number
  type: TokenType
  jti: string
  exp: number
}

/** The ids of revoked refresh tokens, with the time when they would have expired anyway. */
const revokedTokens = new Map<string, number>()

function createToken(userId: number, type: TokenType): string {
  // Anyone can decode a JWT and read these claims, so they must not contain secrets.
  // What nobody can do without the JWT_SECRET is change them.
  return jwt.sign({ id: userId, type }, JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: type === 'access' ? ACCESS_TOKEN_SECONDS : REFRESH_TOKEN_SECONDS,
    jwtid: randomUUID(),
  })
}

/** Checks the signature, whether the token has expired, and whether it was revoked. */
export function verifyToken(token: string, type?: TokenType): Claims {
  let claims: Claims
  try {
    claims = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }) as Claims
  } catch {
    throw new UnauthenticatedError('Token is invalid or expired.')
  }
  if (type && claims.type !== type) throw new UnauthenticatedError(`Token is not of type ${type}.`)
  if (revokedTokens.has(claims.jti)) throw new UnauthenticatedError('Token is revoked.')
  return claims
}

export function logIn(username: string, password: string) {
  const user = users.find((user) => user.username === username)
  if (!user || !isPasswordCorrect(password, user.passwordHash)) {
    // Don't say which of the two was wrong, or an attacker learns which usernames exist.
    throw new UnauthenticatedError('Wrong username or password.')
  }
  return { access: createToken(user.id, 'access'), refresh: createToken(user.id, 'refresh') }
}

/** An access token is short-lived. With a refresh token, a client gets a new one without a password. */
export function refreshAccessToken(refreshToken: string) {
  return { access: createToken(verifyToken(refreshToken, 'refresh').id, 'access') }
}

/** Afterwards, the refresh token can't be used anymore. Access tokens stay valid until they expire. */
export function revokeRefreshToken(refreshToken: string) {
  const { jti, exp } = verifyToken(refreshToken, 'refresh')
  for (const [id, expiresAt] of revokedTokens) {
    if (expiresAt * 1000 < Date.now()) revokedTokens.delete(id)
  }
  revokedTokens.set(jti, exp)
}

export function getUserByToken(accessToken: string): User {
  const { id } = verifyToken(accessToken, 'access')
  const user = users.find((user) => user.id === id)
  if (!user) throw new UnauthenticatedError('User not found.')
  return user
}
