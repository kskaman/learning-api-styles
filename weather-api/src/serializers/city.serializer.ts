import { CITY_FIELDS, type City, type CityField } from '../types/city'

/**
 * Decides how a city looks to the outside. Because it lists the fields, adding an
 * internal property to City doesn't expose it by accident.
 *
 * With `fields`, it returns only a part of the city: a partial response.
 */
export function serializeCity(city: City, fields: readonly CityField[] = CITY_FIELDS) {
  return Object.fromEntries(fields.map((field) => [field, city[field]]))
}
