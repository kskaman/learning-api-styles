// What the app can do with cities. Nothing in here knows about HTTP,
// so GraphQL and the other API styles can use the same functions later.
import { randomUUID } from 'node:crypto'
import { cities } from '../data/cities'
import { AlreadyDeletedError, NotFoundError, ValidationError } from '../errors/errors'
import type { City, CityField, CityInput } from '../types/city'

export interface CityQuery {
  /** Finds cities that contain the text, for example { region: 'africa' }. */
  search: Partial<Record<CityField, string>>
  sort: { field: CityField; descending: boolean }
  includeDeleted: boolean
  page: number
  pageSize: number
}

/** Returns one page of the cities, and how many there are in total. */
export function listCities({ search, sort, includeDeleted, page, pageSize }: CityQuery) {
  const matches = cities
    .filter((city) => includeDeleted || !city.deleted)
    .filter((city) =>
      Object.entries(search).every(([field, text]) =>
        String(city[field as CityField]).toLowerCase().includes(text.toLowerCase()),
      ),
    )
    .sort((a, b) => compare(a[sort.field], b[sort.field]) * (sort.descending ? -1 : 1))

  const start = (page - 1) * pageSize
  if (page > 1 && start >= matches.length) throw new NotFoundError('Invalid page.')
  return { count: matches.length, cities: matches.slice(start, start + pageSize) }
}

function compare(a: City[CityField], b: City[CityField]): number {
  return typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))
}

/** Also finds soft-deleted cities, which you can tell by their `deleted` field. */
export function getCity(uuid: string): City {
  const city = cities.find((city) => city.uuid === uuid)
  if (!city) throw new NotFoundError(`City ${uuid} not found.`)
  return city
}

export function createCity(input: CityInput): City {
  checkNameIsFree(input.name)
  const city: City = { uuid: randomUUID(), ...input, deleted: false }
  cities.push(city)
  return city
}

/** Changes the given fields. For a complete update, that is all of them. */
export function updateCity(uuid: string, changes: Partial<CityInput>): City {
  const city = getCity(uuid)
  if (city.deleted) throw new NotFoundError(`City ${uuid} not found.`)
  if (changes.name !== undefined) checkNameIsFree(changes.name, city)
  return Object.assign(city, changes)
}

/** A soft delete only hides the city, a hard delete removes it for good. */
export function deleteCity(uuid: string, softDelete: boolean): City {
  const city = getCity(uuid)
  if (!softDelete) {
    cities.splice(cities.indexOf(city), 1)
    return city
  }
  if (city.deleted) throw new AlreadyDeletedError(`City ${uuid} is already soft deleted.`)
  city.deleted = true
  return city
}

function checkNameIsFree(name: string, except?: City) {
  if (cities.some((city) => city !== except && city.name === name)) {
    throw new ValidationError([`name: City ${name} already exists.`])
  }
}
