import { z } from 'zod'

const text = z.string().min(1)

export const loginSchema = z.object({ username: text, password: text })
export const refreshSchema = z.object({ refresh: text })
export const tokenSchema = z.object({ token: text })
