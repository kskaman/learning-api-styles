const env = process.env

export const PORT = Number(env.PORT ?? 3000)
export const TLS = process.argv.includes('--tls')
export const IS_PRODUCTION = env.NODE_ENV === 'production'

// Whoever knows the secret can create a valid admin token, so the default is for development only.
if (IS_PRODUCTION && !env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production')
}
export const JWT_SECRET = env.JWT_SECRET ?? 'development-only-secret-never-use-in-production'
export const ACCESS_TOKEN_SECONDS = 5 * 60
export const REFRESH_TOKEN_SECONDS = 24 * 60 * 60

export const API_VERSIONS = ['v1', 'v2']
export const DEFAULT_API_VERSION = 'v1'

export const DEFAULT_PAGE_SIZE = 3
export const MAX_PAGE_SIZE = 100

export const CACHE_SECONDS = 30
export const ANONYMOUS_REQUESTS_PER_MINUTE = Number(env.ANONYMOUS_REQUESTS_PER_MINUTE ?? 1000)
