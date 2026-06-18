import { z } from 'zod';

export const createSuggestionSchema = z.object({
  query: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  body: z.object({
    type: z.enum(['SUGGESTION', 'RULE']),
    content: z.string().trim().min(10, 'Please provide at least 10 characters').max(2000),
  }),
});

export const listSuggestionsSchema = z.object({
  body: z.object({}).passthrough(),
  params: z.object({}).passthrough(),
  query: z
    .object({
      page: z.string().optional(),
      pageSize: z.string().optional(),
    })
    .passthrough(),
});
