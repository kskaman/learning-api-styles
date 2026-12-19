import { z } from 'zod'
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../config'
import { ValidationError } from '../errors/errors'
import type { CityQuery } from '../services/city.service'
import { CITY_FIELDS, type CityField } from '../types/city'
import { validate } from './validate'

const text = z.string().trim().min(1).max(255)

/** The body of POST and PUT. Fields that aren't listed, such as `uuid`, are ignored. */
export const citySchema = z.object({
  name: text,
  country: text,
  region: text,
  timezone: text,
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
})

/** The body of PATCH: the same rules, but every field is optional. */
export const cityChangesSchema = citySchema.partial()

// Query parameters always arrive as text, so they also have to be converted.
const boolean = z.enum(['true', 'false']).transform((value) => value === 'true')
const field = z.enum(CITY_FIELDS)
const fields = z
  .string()
  .transform((value) => value.split(','))
  .pipe(z.array(field))
  .optional()

const listSchema = z.object({
  fields,
  sort: z
    .string()
    .default('name')
    .transform((value) => ({ field: value.replace(/^-/, ''), descending: value.startsWith('-') }))
    .pipe(z.object({ field, descending: z.boolean() })),
  include_deleted: boolean.default(false),
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
})

export const getQuerySchema = z.object({ fields })
export const deleteQuerySchema = z.object({ soft_delete: boolean.default(true) })

/** Reads ?search_region=africa&sort=-name&page=2&page_size=5&include_deleted=true&fields=uuid,name */
export function parseListQuery(query: Record<string, unknown>): CityQuery & { fields?: CityField[] } {
  const { fields, sort, include_deleted, page, page_size } = validate(listSchema, query)
  return { fields, sort, includeDeleted: include_deleted, page, pageSize: page_size, search: parseSearch(query) }
}

/** The names of these parameters depend on the field: search_name, search_region and so on. */
function parseSearch(query: Record<string, unknown>): CityQuery['search'] {
  const search: CityQuery['search'] = {}
  const errors: string[] = []
  for (const [name, value] of Object.entries(query)) {
    if (!name.startsWith('search_')) continue
    const result = field.safeParse(name.slice('search_'.length))
    if (!result.success) errors.push(`${name}: This field is not searchable.`)
    else if (typeof value !== 'string' || !value) errors.push(`${name}: A single value is required.`)
    else search[result.data] = value
  }
  if (errors.length) throw new ValidationError(errors)
  return search
}
