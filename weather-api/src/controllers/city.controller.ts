// Translates between HTTP and the service. Every function follows the same order:
// validate the request, do the work, respond. The book calls it defensive programming.
import type { Request, Response } from 'express'
import { serializeCity } from '../serializers/city.serializer'
import * as cityService from '../services/city.service'
import {
  cityChangesSchema,
  citySchema,
  deleteQuerySchema,
  getQuerySchema,
  parseListQuery,
} from '../validation/city.validation'
import { validate } from '../validation/validate'

type CityRequest = Request<{ uuid: string }>

export function listCities(req: Request, res: Response) {
  const query = parseListQuery(req.query)
  const { count, cities } = cityService.listCities(query)
  const { page, pageSize, fields } = query
  res.json({
    count,
    next: page * pageSize < count ? pageUrl(req, page + 1) : null,
    previous: page > 1 ? pageUrl(req, page - 1) : null,
    results: cities.map((city) => serializeCity(city, fields)),
  })
}

/** The URL of the current request, with another page number. */
function pageUrl(req: Request, page: number): string {
  const url = new URL(req.originalUrl, `${req.protocol}://${req.get('host')}`)
  url.searchParams.set('page', String(page))
  return url.href
}

export function getCity(req: CityRequest, res: Response) {
  const { fields } = validate(getQuerySchema, req.query)
  const city = cityService.getCity(req.params.uuid)
  res.json({ results: [serializeCity(city, fields)] })
}

export function createCity(req: Request, res: Response) {
  const input = validate(citySchema, req.body)
  const city = cityService.createCity(input)
  // 201 (Created) comes with the URL of the new resource.
  res.status(201).location(`/api/cities/${city.uuid}`).json({ results: [serializeCity(city)] })
}

/** PUT, a complete update: the request has to contain the whole city. */
export function replaceCity(req: CityRequest, res: Response) {
  const input = validate(citySchema, req.body)
  const city = cityService.updateCity(req.params.uuid, input)
  res.json({ results: [serializeCity(city)] })
}

/** PATCH, a partial update: the request contains only what should change. */
export function updateCity(req: CityRequest, res: Response) {
  const changes = validate(cityChangesSchema, req.body)
  const city = cityService.updateCity(req.params.uuid, changes)
  res.json({ results: [serializeCity(city)] })
}

export function deleteCity(req: CityRequest, res: Response) {
  const { soft_delete } = validate(deleteQuerySchema, req.query)
  const city = cityService.deleteCity(req.params.uuid, soft_delete)
  res.json({ results: [serializeCity(city)] })
}
