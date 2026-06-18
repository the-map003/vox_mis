import type { Request, Response } from 'express';
import { ok } from '../utils/apiResponse.js';
import { SuggestionsService } from '../services/suggestions.service.js';
import type { ChoirSuggestionType } from '@prisma/client';

const service = new SuggestionsService();

function toInt(v: unknown, fallback: number) {
  const n = typeof v === 'string' ? Number(v) : fallback;
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export class SuggestionsController {
  async list(req: Request, res: Response) {
    const page = toInt(req.query.page, 1);
    const pageSize = Math.min(toInt(req.query.pageSize, 50), 100);

    const result = await service.list({ page, pageSize });
    return res.json({ ...ok(result.items, 'Suggestions retrieved'), pagination: result.pagination });
  }

  async create(req: Request, res: Response) {
    const { type, content } = req.body as { type: ChoirSuggestionType; content: string };
    const suggestion = await service.create(type, content.trim());
    return res.status(201).json(ok(suggestion, 'Suggestion submitted anonymously'));
  }
}
