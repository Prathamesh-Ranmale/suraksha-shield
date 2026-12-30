const mongoose = require('mongoose');
const {
  RISK_LEVELS,
  POLICY_STATUSES,
  PRICING_BASES,
  DOCUMENT_TYPES,
  PAYMENT_FREQUENCIES,
} = require('../config/constants');

const { Schema } = mongoose;

const policyDocumentSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    documentType: {
      type: String,
      enum: DOCUMENT_TYPES,
      default: 'brochure',
    },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true, min: 0 },
    storageDriver: { type: String, default: 'local' },
    storageKey: { type: String, required: true },
    version: { type: Number, default: 1, min: 1 },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    uploadedAt: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
  },
  { _id: true }
);

const policySchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Policy name is required'],
      trim: true,
      maxlength: 160,
    },
    type: {
      type: String,
      required: [true, 'Insurance category/type is required'],
      lowercase: true,
      trim: true,
      index: true,
    },
    provider: {
      type: String,
      required: [true, 'Provider name is required'],
      trim: true,
    },
    providerId: {
      type: Schema.Types.ObjectId,
      ref: 'Provider',
      default: null,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 3000,
    },
    premium: {
      type: Number,
      required: [true, 'Premium is required'],
      min: [0, 'Premium cannot be negative'],
    },
    paymentFrequency: {
      type: String,
      enum: PAYMENT_FREQUENCIES,
      default: 'annual',
    },
    coverage: {
      type: Number,
      required: [true, 'Coverage amount is required'],
      min: [1, 'Coverage amount must be greater than zero'],
    },
    riskLevel: {
      type: String,
      required: [true, 'Risk classification is required'],
      enum: RISK_LEVELS,
      lowercase: true,
      index: true,
    },
    minAge: {
      type: Number,
      default: 18,
      min: 0,
      max: 120,
    },
    maxAge: {
      type: Number,
      default: 65,
      min: 0,
      max: 120,
      validate: {
        validator(val) {
          return this.minAge == null || val >= this.minAge;
        },
        message: 'maxAge must be greater than or equal to minAge',
      },
    },
    durationYears: {
      type: Number,
      default: 1,
      min: 1,
      max: 100,
    },
    waitingPeriodDays: {
      type: Number,
      default: 30,
      min: 0,
    },
    deductible: {
      type: Number,
      default: 0,
      min: 0,
    },
    addOns: {
      type: [String],
      default: [],
    },
    tags: {
      type: [String],
      default: [],
    },
    validityStart: {
      type: Date,
      default: () => new Date('2025-01-01T00:00:00.000Z'),
    },
    validityEnd: {
      type: Date,
      default: () => new Date('2030-12-31T23:59:59.999Z'),
      validate: {
        validator(val) {
          if (!val || !this.validityStart) return true;
          return val >= this.validityStart;
        },
        message: 'validityEnd must be on or after validityStart',
      },
    },
    status: {
      type: String,
      enum: POLICY_STATUSES,
      default: 'active',
      index: true,
    },
    pricingBasis: {
      type: String,
      enum: PRICING_BASES,
      default: 'indicative_sample',
    },
    quoteSource: {
      type: String,
      trim: true,
      default: 'Demonstration sample pricing — not a guaranteed customer quotation',
    },
    lastVerifiedDate: {
      type: Date,
      default: Date.now,
    },
    officialUrl: {
      type: String,
      trim: true,
      default: '',
    },
    claimSettlementInfo: {
      ratioPercent: { type: Number, min: 0, max: 100, default: null },
      reportingPeriod: { type: String, trim: true, default: '' },
      source: { type: String, trim: true, default: '' },
    },
    documents: {
      type: [policyDocumentSchema],
      default: [],
    },
    // Extensible category-specific metadata (health, life, car, or future categories)
    categoryAttributes: {
      type: Schema.Types.Mixed,
      default: {},
    },
    version: {
      type: Number,
      default: 1,
      min: 1,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    collection: 'policies',
    timestamps: true,
  }
);

// Performance indexes for discovery, filtering, and backtracking candidate pre-filtering
policySchema.index({ type: 1, status: 1, premium: 1 });
policySchema.index({ type: 1, status: 1, coverage: -1 });
policySchema.index({ providerId: 1, status: 1 });
policySchema.index({ status: 1, validityEnd: 1 });
policySchema.index({ minAge: 1, maxAge: 1 });
policySchema.index({ riskLevel: 1, type: 1 });
policySchema.index({ name: 'text', provider: 'text', description: 'text' });

module.exports = mongoose.model('Policy', policySchema);
