import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { SuggestionsController } from '../controllers/suggestions.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createSuggestionSchema, listSuggestionsSchema } from '../schemas/suggestions.schemas.js';

const controller = new SuggestionsController();
export const suggestionsRoutes = Router();

const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'production' ? 10 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, data: null, message: 'Too many submissions. Please try again later.' },
});

suggestionsRoutes.get('/', validate(listSuggestionsSchema), asyncHandler((req, res) =>
  controller.list(req, res),
));

suggestionsRoutes.post('/', submitLimiter, validate(createSuggestionSchema), asyncHandler((req, res) =>
  controller.create(req, res),
));
