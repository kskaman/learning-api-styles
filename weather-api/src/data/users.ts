import { hashPassword } from '../services/password'
import type { User } from '../types/user'

// WARNING: never put passwords in real code. They are here only so that the app runs without setup.
// The second user isn't an admin, so you can see the difference between 401 and 403.
export const users: User[] = [
  { id: 1, username: 'admin', passwordHash: hashPassword('admin'), isAdmin: true },
  { id: 2, username: 'user', passwordHash: hashPassword('user'), isAdmin: false },
]
