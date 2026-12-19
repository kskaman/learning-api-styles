// Nothing in here knows about HTTP or GraphQL.
import { cities } from '../data/cities'
import type { Forecast } from '../types/forecast'

export const FORECAST_DAYS = 7

/**
 * Returns the forecasts of several cities at once, in the order of the uuids.
 * Every call stands for one query to a database. The log shows how many there are.
 */
export async function getForecasts(uuids: readonly string[]): Promise<Forecast[][]> {
  console.log(`[database] forecasts of ${uuids.length} ${uuids.length === 1 ? 'city' : 'cities'}`)
  return uuids.map((uuid) => Array.from({ length: FORECAST_DAYS }, (_, day) => inventForecast(uuid, day)))
}

/** We have no weather station, so the numbers are made up. The same city and day always give the same weather. */
function inventForecast(uuid: string, day: number): Forecast {
  const latitude = cities.find((city) => city.uuid === uuid)?.latitude ?? 0
  const luck = parseInt(uuid.slice(day, day + 4), 16) || 0
  const date = new Date(Date.now() + day * 24 * 60 * 60 * 1000)
  return {
    date: date.toISOString().slice(0, 10),
    temperature: Math.round(32 - Math.abs(latitude) / 2 + (luck % 7) - 3),
    rainProbability: luck % 101,
  }
}
