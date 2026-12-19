import DataLoader from 'dataloader'
import type { Request } from 'express'
import { checkAdmin, getUser } from '../middleware/auth'
import { getForecasts } from '../services/forecast.service'

/** What the resolvers of one request share. Every request gets a new one, so nobody sees the data of others. */
export function createContext(req: Request) {
  return {
    requireAdmin: () => checkAdmin(getUser(req)),

    // Collects the cities that the resolvers ask for, and then gets all their forecasts in one go.
    forecasts: new DataLoader(getForecasts),
  }
}

export type Context = ReturnType<typeof createContext>
