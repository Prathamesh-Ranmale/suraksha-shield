const mongoose = require('mongoose');

const { Schema } = mongoose;

const providerSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Provider name is required'],
      unique: true,
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
    logoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    logoStorageKey: {
      type: String,
      default: '',
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    contactPhone: {
      type: String,
      trim: true,
      default: '',
    },
    isVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    claimSettlementInfo: {
      ratioPercent: { type: Number, min: 0, max: 100, default: null },
      reportingPeriod: { type: String, trim: true, default: '' },
      source: { type: String, trim: true, default: '' },
      lastVerifiedDate: { type: Date, default: null },
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    collection: 'providers',
    timestamps: true,
  }
);

providerSchema.index({ name: 'text', description: 'text' });
providerSchema.index({ isActive: 1, isVerified: 1 });

module.exports = mongoose.model('Provider', providerSchema);
