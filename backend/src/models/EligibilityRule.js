const mongoose = require('mongoose');

const { Schema } = mongoose;

const eligibilityRuleSchema = new Schema(
  {
    policyId: {
      type: Schema.Types.ObjectId,
      ref: 'Policy',
      required: true,
      index: true,
    },
    ruleType: {
      type: String,
      enum: ['age', 'income', 'family_size', 'vehicle_age', 'pre_existing', 'occupation', 'custom'],
      required: true,
    },
    operator: {
      type: String,
      enum: ['eq', 'neq', 'gte', 'lte', 'between', 'in', 'not_in'],
      required: true,
    },
    value: {
      type: Schema.Types.Mixed,
      default: null,
    },
    minValue: {
      type: Number,
      default: null,
    },
    maxValue: {
      type: Number,
      default: null,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    isMandatory: {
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
    collection: 'eligibilityRules',
    timestamps: true,
  }
);

eligibilityRuleSchema.index({ policyId: 1, ruleType: 1, isActive: 1 });

module.exports = mongoose.model('EligibilityRule', eligibilityRuleSchema);
