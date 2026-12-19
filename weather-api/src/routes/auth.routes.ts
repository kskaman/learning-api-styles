import { Router } from 'express'
import * as authController from '../controllers/auth.controller'
import { methodNotAllowed } from '../middleware/errors'

export const authRoutes = Router()

authRoutes.route('/obtain').post(authController.obtainTokens).all(methodNotAllowed('POST'))
authRoutes.route('/refresh').post(authController.refreshToken).all(methodNotAllowed('POST'))
authRoutes.route('/revoke').post(authController.revokeToken).all(methodNotAllowed('POST'))
authRoutes.route('/verify').post(authController.verifyToken).all(methodNotAllowed('POST'))
