const { z } = require('zod');
const {
  RISK_LEVELS,
  PAYMENT_FREQUENCIES,
  DOCUMENT_TYPES,
  ENQUIRY_STATUSES,
} = require('../config/constants');
const { objectIdSchema, paginationQuerySchema } = require('./commonValidators');

const recommendationRequestSchema = z
  .object({
    category: z.string().trim().min(2).max(40).toLowerCase(),
    budget: z.coerce.number().min(0, 'Budget cannot be negative'),
    requiredCoverage: z.coerce.number().min(0, 'Required coverage cannot be negative'),
    maxCoverage: z.coerce.number().min(0).nullable().optional(),
    riskPreference: z.enum([...RISK_LEVELS, 'any']).default('any'),
    strictRisk: z.boolean().optional(),
    preferredProviders: z.array(z.string().trim().min(1)).optional(),
    paymentFrequency: z.enum(PAYMENT_FREQUENCIES).optional(),
    age: z.coerce.number().int().min(0).max(120).nullable().optional(),
    desiredBenefits: z.array(z.string().trim().min(1)).optional(),
    mode: z.enum(['single', 'portfolio']).default('single'),
    categoryDetails: z.record(z.any()).optional(),
    sensitiveDataConsent: z.boolean().optional(),
    scoringWeights: z
      .object({
        coverageSuitability: z.coerce.number().min(0).max(1).optional(),
        premiumAffordability: z.coerce.number().min(0).max(1).optional(),
        benefitsSuitability: z.coerce.number().min(0).max(1).optional(),
        customerPreferences: z.coerce.number().min(0).max(1).optional(),
      })
      .optional(),
  })
  .refine(
    (d) => d.maxCoverage == null || d.maxCoverage >= d.requiredCoverage,
    { message: 'maxCoverage must be >= requiredCoverage', path: ['maxCoverage'] }
  );

const createComparisonSchema = z.object({
  policyIds: z
    .array(objectIdSchema)
    .min(2, 'Select at least 2 policies to compare.')
    .max(4, 'You can compare up to 4 policies at a time.'),
  title: z.string().trim().max(160).optional(),
  notes: z.string().trim().max(500).optional(),
});

const savePolicySchema = z.object({
  policyId: objectIdSchema,
  notes: z.string().trim().max(500).optional(),
});

const createEnquirySchema = z.object({
  policyId: objectIdSchema,
  message: z.string().trim().max(2000).optional(),
  contactEmail: z.string().trim().email('Valid email required'),
  contactPhone: z.string().trim().max(25).optional(),
  followUpConsent: z.boolean().refine((v) => v === true, {
    message: 'Please provide explicit consent for follow-up contact.',
  }),
});

const updateEnquiryStatusSchema = z.object({
  status: z.enum(ENQUIRY_STATUSES),
  note: z.string().trim().max(1000).optional(),
  adminNotes: z.string().trim().max(2000).optional(),
});

const uploadDocumentBodySchema = z.object({
  title: z.string().trim().min(2).max(160),
  documentType: z.enum(DOCUMENT_TYPES).default('brochure'),
});

const createAnnouncementSchema = z.object({
  title: z.string().trim().min(2).max(160),
  message: z.string().trim().min(5).max(1000),
});

const chatbotQuerySchema = z.object({
  question: z.string().trim().min(2, 'Question is required').max(600),
  policyIds: z.array(objectIdSchema).max(4).optional(),
  recommendationId: objectIdSchema.optional(),
});

const historyQuerySchema = z.object(paginationQuerySchema);

module.exports = {
  recommendationRequestSchema,
  createComparisonSchema,
  savePolicySchema,
  createEnquirySchema,
  updateEnquiryStatusSchema,
  uploadDocumentBodySchema,
  createAnnouncementSchema,
  chatbotQuerySchema,
  historyQuerySchema,
};
