const { z } = require('zod');
const {
  RISK_LEVELS,
  POLICY_STATUSES,
  PRICING_BASES,
  PAYMENT_FREQUENCIES,
} = require('../config/constants');
const { objectIdSchema, paginationQuerySchema } = require('./commonValidators');

const basePolicyFields = {
  name: z.string().trim().min(2, 'Policy name is required').max(160),
  type: z.string().trim().min(2, 'Insurance category is required').max(40).toLowerCase(),
  provider: z.string().trim().min(2, 'Provider name is required').max(120),
  providerId: objectIdSchema.nullable().optional(),
  description: z.string().trim().max(3000).optional(),
  premium: z.coerce.number().min(0, 'Premium cannot be negative'),
  paymentFrequency: z.enum(PAYMENT_FREQUENCIES).optional(),
  coverage: z.coerce.number().positive('Coverage must be greater than zero'),
  riskLevel: z.enum(RISK_LEVELS),
  minAge: z.coerce.number().int().min(0).max(120).optional(),
  maxAge: z.coerce.number().int().min(0).max(120).optional(),
  durationYears: z.coerce.number().int().min(1).max(100).optional(),
  waitingPeriodDays: z.coerce.number().int().min(0).optional(),
  deductible: z.coerce.number().min(0).optional(),
  addOns: z.array(z.string().trim().min(1).max(120)).optional(),
  tags: z.array(z.string().trim().min(1).max(60)).optional(),
  validityStart: z.coerce.date().optional(),
  validityEnd: z.coerce.date().optional(),
  status: z.enum(POLICY_STATUSES).optional(),
  pricingBasis: z.enum(PRICING_BASES).optional(),
  quoteSource: z.string().trim().max(300).optional(),
  lastVerifiedDate: z.coerce.date().optional(),
  officialUrl: z.string().trim().url('Must be a valid URL').or(z.literal('')).optional(),
  claimSettlementInfo: z
    .object({
      ratioPercent: z.coerce.number().min(0).max(100).nullable().optional(),
      reportingPeriod: z.string().trim().max(80).optional(),
      source: z.string().trim().max(240).optional(),
    })
    .optional(),
  categoryAttributes: z.record(z.any()).optional(),
};

const createPolicySchema = z
  .object(basePolicyFields)
  .refine(
    (data) => data.minAge == null || data.maxAge == null || data.maxAge >= data.minAge,
    { message: 'maxAge must be greater than or equal to minAge', path: ['maxAge'] }
  )
  .refine(
    (data) =>
      !data.validityStart || !data.validityEnd || data.validityEnd >= data.validityStart,
    { message: 'validityEnd must be on or after validityStart', path: ['validityEnd'] }
  );

const updatePolicySchema = z
  .object(basePolicyFields)
  .partial()
  .strict()
  .refine(
    (data) => data.minAge == null || data.maxAge == null || data.maxAge >= data.minAge,
    { message: 'maxAge must be greater than or equal to minAge', path: ['maxAge'] }
  )
  .refine(
    (data) =>
      !data.validityStart || !data.validityEnd || data.validityEnd >= data.validityStart,
    { message: 'validityEnd must be on or after validityStart', path: ['validityEnd'] }
  );

const updatePolicyStatusSchema = z.object({
  status: z.enum(POLICY_STATUSES),
});

const listPoliciesQuerySchema = z.object({
  ...paginationQuerySchema,
  search: z.string().trim().max(120).optional(),
  type: z.string().trim().max(40).optional(),
  provider: z.string().trim().max(120).optional(),
  providerId: objectIdSchema.optional(),
  riskLevel: z.enum([...RISK_LEVELS, 'all']).optional(),
  status: z.enum([...POLICY_STATUSES, 'all']).optional(),
  minPremium: z.coerce.number().min(0).optional(),
  maxPremium: z.coerce.number().min(0).optional(),
  minCoverage: z.coerce.number().min(0).optional(),
  maxCoverage: z.coerce.number().min(0).optional(),
  age: z.coerce.number().int().min(0).max(120).optional(),
  durationYears: z.coerce.number().int().min(1).max(100).optional(),
  benefit: z.string().trim().max(120).optional(),
  sortBy: z
    .enum(['premium_asc', 'premium_desc', 'coverage_asc', 'coverage_desc', 'newest', 'name_asc'])
    .optional(),
});

const createBenefitSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).optional(),
  category: z.string().trim().max(60).optional(),
  limitAmount: z.coerce.number().min(0).nullable().optional(),
  isCore: z.boolean().optional(),
});

const createExclusionSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).optional(),
  severity: z.enum(['standard', 'major', 'permanent']).optional(),
});

const createEligibilityRuleSchema = z.object({
  ruleType: z.enum(['age', 'income', 'family_size', 'vehicle_age', 'pre_existing', 'occupation', 'custom']),
  operator: z.enum(['eq', 'neq', 'gte', 'lte', 'between', 'in', 'not_in']),
  value: z.any().optional(),
  minValue: z.coerce.number().nullable().optional(),
  maxValue: z.coerce.number().nullable().optional(),
  description: z.string().trim().max(500).optional(),
  isMandatory: z.boolean().optional(),
});

const csvImportSchema = z.object({
  csv: z.string().min(10, 'CSV content is required').max(500000, 'CSV payload is too large'),
});

module.exports = {
  createPolicySchema,
  updatePolicySchema,
  updatePolicyStatusSchema,
  listPoliciesQuerySchema,
  createBenefitSchema,
  createExclusionSchema,
  createEligibilityRuleSchema,
  csvImportSchema,
};
