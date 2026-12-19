import type { z } from 'zod'
import { ValidationError } from '../errors/errors'

/** Returns the checked and converted data, or throws a ValidationError with everything that is wrong. */
export function validate<T extends z.ZodType>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data)
  if (result.success) return result.data
  throw new ValidationError(
    result.error.issues.map(({ path, message }) => (path.length ? `${path.join('.')}: ${message}` : message)),
  )
}
