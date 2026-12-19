// What can go wrong, in terms of the app and not of HTTP.
// middleware/errors.ts decides which status code belongs to each of them.

export class NotFoundError extends Error {}

export class AlreadyDeletedError extends Error {}

/** Holds all the problems of a request, so that a client can fix them at once. */
export class ValidationError extends Error {
  constructor(readonly errors: string[]) {
    super(errors.join(' '))
  }
}

/** We don't know who you are. */
export class UnauthenticatedError extends Error {}

/** We know who you are, but you aren't allowed to do this. */
export class ForbiddenError extends Error {}
