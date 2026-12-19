import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

// Only a hash is stored. If it leaks, it can't be turned back into the password.

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`
}

export function isPasswordCorrect(password: string, passwordHash: string): boolean {
  const [salt = '', hash = ''] = passwordHash.split(':')
  return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, 'hex'))
}
