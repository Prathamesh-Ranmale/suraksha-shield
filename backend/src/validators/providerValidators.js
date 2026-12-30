const { z } = require('zod');
const { paginationQuerySchema } = require('./commonValidators');

const claimSettlementSchema = z
  .object({
    ratioPercent: z.coerce.number().min(0).max(100).nullable().optional(),
    reportingPeriod: z.string().trim().max(80).optional(),
    source: z.string().trim().max(240).optional(),
    lastVerifiedDate: z.coerce.date().nullable().optional(),
  })
  .optional();

const createProviderSchema = z.object({
  name: z.string().trim().min(2, 'Provider name is required').max(120),
  description: z.string().trim().max(2000).optional(),
  logoUrl: z.string().trim().url('Must be a valid URL').or(z.literal('')).optional(),
  website: z.string().trim().url('Must be a valid URL').or(z.literal('')).optional(),
  contactEmail: z.string().trim().email('Must be a valid email').or(z.literal('')).optional(),
  contactPhone: z.string().trim().max(30).optional(),
  isVerified: z.boolean().optional(),
  isActive: z.boolean().optional(),
  claimSettlementInfo: claimSettlementSchema,
});

const updateProviderSchema = createProviderSchema.partial().strict();

const listProvidersQuerySchema = z.object({
  ...paginationQuerySchema,
  search: z.string().trim().max(120).optional(),
  isActive: z.enum(['true', 'false']).optional(),
  isVerified: z.enum(['true', 'false']).optional(),
});

module.exports = {
  createProviderSchema,
  updateProviderSchema,
  listProvidersQuerySchema,
};
