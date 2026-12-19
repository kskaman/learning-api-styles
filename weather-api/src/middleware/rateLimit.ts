import { rateLimit } from 'express-rate-limit'
import { ANONYMOUS_REQUESTS_PER_MINUTE } from '../config'

/**
 * Limits how often an IP address can call the API. After that, it gets 429 (Too Many Requests).
 * Users with a token aren't limited.
 */
export const limitAnonymous = rateLimit({
  windowMs: 60_000,
  limit: ANONYMOUS_REQUESTS_PER_MINUTE,
  skip: (req) => req.user !== undefined,
  standardHeaders: 'draft-6', // tells the client how many requests are left
  legacyHeaders: false,
  message: { errors: ['Too many requests, please try again later.'] },
})
