import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { AuthController } from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../schemas/auth.schemas.js';

const controller = new AuthController();
export const authRoutes = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'production' ? 20 : 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, data: null, message: 'Too many login attempts. Please try again later.' },
});

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Login
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: OK }
 */
authRoutes.post('/login', authLimiter, validate(loginSchema), asyncHandler((req, res) => controller.login(req, res)));

authRoutes.post('/refresh', authLimiter, asyncHandler((req, res) => controller.refresh(req, res)));
authRoutes.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), asyncHandler((req, res) =>
  controller.forgotPassword(req, res),
));
authRoutes.post('/reset-password', authLimiter, validate(resetPasswordSchema), asyncHandler((req, res) =>
  controller.resetPassword(req, res),
));

authRoutes.get('/me', requireAuth, asyncHandler((req, res) => controller.me(req as never, res)));
authRoutes.patch('/profile', requireAuth, validate(updateProfileSchema), asyncHandler((req, res) =>
  controller.updateProfile(req as never, res),
));
authRoutes.post('/logout', requireAuth, asyncHandler((req, res) => controller.logout(req as never, res)));
authRoutes.patch('/change-password', requireAuth, validate(changePasswordSchema), asyncHandler((req, res) =>
  controller.changePassword(req as never, res),
));

