import type { NextFunction, Request, Response } from 'express'

const MAX_ENTRIES = 500
const cache = new Map<string, { body: unknown; expiresAt: number }>()

/**
 * Answers repeated requests from memory, without running the controller.
 * The header X-Cache tells whether that happened.
 *
 * The price is stale data: a new city shows up in a cached list only after it expires.
 * The book uses Redis instead of a Map, so that several servers can share one cache.
 */
export function cacheResponse(seconds: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    // The host is part of the key, because the response contains links to it.
    const key = `${req.protocol}://${req.get('host')}${req.originalUrl}`
    const cached = cache.get(key)
    if (cached && cached.expiresAt > Date.now()) {
      res.set('X-Cache', 'HIT').json(cached.body)
      return
    }

    res.set('X-Cache', 'MISS')
    const sendJson = res.json.bind(res)
    res.json = (body) => {
      if (res.statusCode === 200) {
        cache.delete(key)
        cache.set(key, { body, expiresAt: Date.now() + seconds * 1000 })
        // Every new URL adds an entry, so without a limit a client could fill up the memory.
        if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value!)
      }
      return sendJson(body)
    }
    next()
  }
}
