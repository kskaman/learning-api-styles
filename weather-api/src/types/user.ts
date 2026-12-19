export interface User {
  id: number
  username: string
  passwordHash: string
  isAdmin: boolean
}

declare global {
  namespace Express {
    interface Request {
      /** Set by the authenticate middleware, if the request has a valid token. */
      user?: User
    }
  }
}
