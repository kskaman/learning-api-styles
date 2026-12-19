export interface City {
  uuid: string
  name: string
  country: string
  region: string
  timezone: string
  latitude: number
  longitude: number
  deleted: boolean
}

/** What a client may set. The server controls `uuid` and `deleted`. */
export type CityInput = Omit<City, 'uuid' | 'deleted'>

export const CITY_FIELDS = [
  'uuid',
  'name',
  'country',
  'region',
  'timezone',
  'latitude',
  'longitude',
  'deleted',
] as const satisfies (keyof City)[]

export type CityField = (typeof CITY_FIELDS)[number]
