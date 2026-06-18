import { prisma } from '../config/database.js';
import type { ChoirSuggestionType } from '@prisma/client';

export type SuggestionListFilters = {
  page: number;
  pageSize: number;
};

export class SuggestionsService {
  async list(filters: SuggestionListFilters) {
    const [items, totalItems] = await prisma.$transaction([
      prisma.choirSuggestion.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      }),
      prisma.choirSuggestion.count(),
    ]);

    const totalPages = Math.max(1, Math.ceil(totalItems / filters.pageSize));
    return {
      items,
      pagination: { page: filters.page, pageSize: filters.pageSize, totalItems, totalPages },
    };
  }

  async create(type: ChoirSuggestionType, content: string) {
    return prisma.choirSuggestion.create({
      data: { type, content },
    });
  }
}
