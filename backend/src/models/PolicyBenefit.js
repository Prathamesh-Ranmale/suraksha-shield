const mongoose = require('mongoose');

const { Schema } = mongoose;

const policyBenefitSchema = new Schema(
  {
    policyId: {
      type: Schema.Types.ObjectId,
      ref: 'Policy',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Benefit title is required'],
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    category: {
      type: String,
      trim: true,
      default: 'general',
    },
    limitAmount: {
      type: Number,
      min: 0,
      default: null,
    },
    isCore: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    collection: 'policyBenefits',
    timestamps: true,
  }
);

policyBenefitSchema.index({ policyId: 1, isActive: 1 });
policyBenefitSchema.index({ title: 1 });

module.exports = mongoose.model('PolicyBenefit', policyBenefitSchema);
