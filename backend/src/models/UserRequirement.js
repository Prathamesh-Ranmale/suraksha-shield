const mongoose = require('mongoose');
const { RISK_LEVELS, PAYMENT_FREQUENCIES } = require('../config/constants');

const { Schema } = mongoose;

const userRequirementSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    budget: {
      type: Number,
      required: true,
      min: 0,
    },
    requiredCoverage: {
      type: Number,
      required: true,
      min: 0,
    },
    maxCoverage: {
      type: Number,
      default: null,
      min: 0,
    },
    riskPreference: {
      type: String,
      enum: [...RISK_LEVELS, 'any'],
      default: 'any',
    },
    preferredProviders: {
      type: [String],
      default: [],
    },
    paymentFrequency: {
      type: String,
      enum: PAYMENT_FREQUENCIES,
      default: 'annual',
    },
    age: {
      type: Number,
      min: 0,
      max: 120,
      default: null,
    },
    desiredBenefits: {
      type: [String],
      default: [],
    },
    // Category-specific dynamic fields (health, life, car, or future categories)
    categoryDetails: {
      type: Schema.Types.Mixed,
      default: {},
    },
    sensitiveDataConsent: {
      type: Boolean,
      default: false,
    },
  },
  {
    collection: 'userRequirements',
    timestamps: true,
  }
);

userRequirementSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('UserRequirement', userRequirementSchema);
