const { z } = require('zod');

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const objectIdSchema = z.string().regex(objectIdRegex, 'Invalid identifier format.');

const idParamSchema = z.object({
  id: objectIdSchema,
});

const subItemIdParamSchema = z.object({
  id: objectIdSchema,
  itemId: objectIdSchema,
});

const paginationQuerySchema = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
};

module.exports = {
  objectIdSchema,
  idParamSchema,
  subItemIdParamSchema,
  paginationQuerySchema,
};
