// The schema says what clients can ask for. The resolvers get it.
// Like the controllers of the REST API, they only check the data and call a service.
import { z } from 'zod'
import { NotFoundError } from '../errors/errors'
import * as authService from '../services/auth.service'
import * as cityService from '../services/city.service'
import { FORECAST_DAYS } from '../services/forecast.service'
import type { City } from '../types/city'
import { cityChangesSchema, citySchema, parseListQuery } from '../validation/city.validation'
import { validate } from '../validation/validate'
import type { Context } from './context'

const daysSchema = z.object({ days: z.number().min(1).max(FORECAST_DAYS) })

/** The simple fields are already in the city. GraphQL calls `forecasts` only if somebody asks for it. */
function toCity(city: City) {
  return {
    ...city,
    forecasts: async (args: { days: number }, context: Context) => {
      const { days } = validate(daysSchema, args)
      const forecasts = await context.forecasts.load(city.uuid)
      return forecasts.slice(0, days).map((forecast) => ({ ...forecast, city: () => toCity(city) }))
    },
  }
}

const query = {
  cities(args: { search?: Record<string, string>; sort: string; page: number; pageSize: number }) {
    // The same rules as in the REST API, where the parameters are called search_region and page_size.
    const search = Object.entries(args.search ?? {}).map(([field, text]) => [`search_${field}`, text])
    const { sort, page, pageSize: page_size } = args
    return cityService.listCities(parseListQuery({ sort, page, page_size, ...Object.fromEntries(search) })).cities.map(toCity)
  },

  city({ uuid }: { uuid: string }) {
    try {
      return toCity(cityService.getCity(uuid))
    } catch (error) {
      if (error instanceof NotFoundError) return null // "There is none" is an answer, not an error
      throw error
    }
  },
}

const mutation = {
  obtainJwt: ({ username, password }: { username: string; password: string }) => authService.logIn(username, password),

  refreshJwt: ({ refresh }: { refresh: string }) => authService.refreshAccessToken(refresh).access,

  createCity({ data }: { data: unknown }, context: Context) {
    context.requireAdmin()
    return toCity(cityService.createCity(validate(citySchema, data)))
  },

  updateCity({ uuid, data }: { uuid: string; data: unknown }, context: Context) {
    context.requireAdmin()
    return toCity(cityService.updateCity(uuid, validate(cityChangesSchema, data)))
  },

  deleteCity({ uuid, softDelete }: { uuid: string; softDelete: boolean }, context: Context) {
    context.requireAdmin()
    return toCity(cityService.deleteCity(uuid, softDelete))
  },
}

export const resolvers = { ...query, ...mutation }
