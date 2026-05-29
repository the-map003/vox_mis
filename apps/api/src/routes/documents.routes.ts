import { Router } from 'express';
import { DocumentsController } from '../controllers/documents.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  documentUpload,
  handleDocumentUploadError,
} from '../middleware/documentUpload.middleware.js';
import {
  documentIdParamSchema,
  listDocumentsSchema,
  updateDocumentSchema,
} from '../schemas/documents.schemas.js';

const controller = new DocumentsController();
export const documentsRoutes = Router();

documentsRoutes.use(requireAuth);

documentsRoutes.get('/', validate(listDocumentsSchema), (req, res) => controller.list(req, res));
documentsRoutes.get('/:id', validate(documentIdParamSchema), (req, res) => controller.get(req, res));

/** Any signed-in user may upload; visibility is controlled per document. */
documentsRoutes.post(
  '/',
  documentUpload.single('file'),
  handleDocumentUploadError,
  (req, res) => controller.create(req, res),
);

documentsRoutes.put(
  '/:id',
  validate(updateDocumentSchema),
  (req, res) => controller.update(req, res),
);

documentsRoutes.delete('/:id', validate(documentIdParamSchema), (req, res) => controller.delete(req, res));
