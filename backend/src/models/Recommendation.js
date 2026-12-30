const mongoose = require('mongoose');

const { Schema } = mongoose;

const explanationCheckSchema = new Schema(
  {
    constraint: { type: String, required: true },
    passed: { type: Boolean, required: true },
    message: { type: String, required: true },
  },
  { _id: false }
);

const recommendedItemSchema = new Schema(
  {
    policyIds: [{ type: Schema.Types.ObjectId, ref: 'Policy' }],
    policySnapshots: { type: [Schema.Types.Mixed], default: [] },
    totalPremium: { type: Number, required: true },
    totalCoverage: { type: Number, required: true },
    score: { type: Number, required: true },
    scoreBreakdown: {
      coverageSuitability: { type: Number, default: 0 },
      premiumAffordability: { type: Number, default: 0 },
      benefitsSuitability: { type: Number, default: 0 },
      customerPreferences: { type: Number, default: 0 },
    },
    checks: { type: [explanationCheckSchema], default: [] },
    matchedBenefits: { type: [String], default: [] },
    summary: { type: String, default: '' },
  },
  { _id: false }
);

const rejectedItemSchema = new Schema(
  {
    policyId: { type: Schema.Types.ObjectId, ref: 'Policy', default: null },
    policyName: { type: String, required: true },
    provider: { type: String, default: '' },
    reasons: { type: [String], default: [] },
    checks: { type: [explanationCheckSchema], default: [] },
  },
  { _id: false }
);

const recommendationSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requirementId: {
      type: Schema.Types.ObjectId,
      ref: 'UserRequirement',
      default: null,
    },
    category: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    mode: {
      type: String,
      enum: ['single', 'portfolio'],
      default: 'single',
    },
    requirementsSnapshot: {
      type: Schema.Types.Mixed,
      required: true,
    },
    scoringWeightsUsed: {
      coverageSuitability: { type: Number, default: 0.35 },
      premiumAffordability: { type: Number, default: 0.30 },
      benefitsSuitability: { type: Number, default: 0.20 },
      customerPreferences: { type: Number, default: 0.15 },
    },
    recommendedResults: {
      type: [recommendedItemSchema],
      default: [],
    },
    rejectedPolicies: {
      type: [rejectedItemSchema],
      default: [],
    },
    algorithmMeta: {
      engine: { type: String, default: 'backtracking' },
      totalScanned: { type: Number, default: 0 },
      candidatesAfterPrefilter: { type: Number, default: 0 },
      branchesExplored: { type: Number, default: 0 },
      branchesPruned: { type: Number, default: 0 },
      executionTimeMs: { type: Number, default: 0 },
      truncated: { type: Boolean, default: false },
    },
    disclaimer: {
      type: String,
      default:
        'Recommendations are illustrative comparisons based on stored policy data and do not guarantee underwriting acceptance or policy issuance.',
    },
  },
  {
    collection: 'recommendations',
    timestamps: true,
  }
);

recommendationSchema.index({ userId: 1, createdAt: -1 });
recommendationSchema.index({ category: 1, createdAt: -1 });

module.exports = mongoose.model('Recommendation', recommendationSchema);
