import { Router } from 'express'
import { CACHE_SECONDS } from '../config'
import * as cityController from '../controllers/city.controller'
import { requireAdmin } from '../middleware/auth'
import { cacheResponse } from '../middleware/cache'
import { methodNotAllowed } from '../middleware/errors'

export const cityRoutes = Router()

// The collection: all cities
cityRoutes
  .route('/')
  .get(cacheResponse(CACHE_SECONDS), cityController.listCities)
  .post(requireAdmin, cityController.createCity)
  .all(methodNotAllowed('GET', 'HEAD', 'POST'))

// A single resource in the collection
cityRoutes
  .route('/:uuid')
  .get(cityController.getCity)
  .put(requireAdmin, cityController.replaceCity)
  .patch(requireAdmin, cityController.updateCity)
  .delete(requireAdmin, cityController.deleteCity)
  .all(methodNotAllowed('GET', 'HEAD', 'PUT', 'PATCH', 'DELETE'))
