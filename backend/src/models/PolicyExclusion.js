const mongoose = require('mongoose');

const { Schema } = mongoose;

const policyExclusionSchema = new Schema(
  {
    policyId: {
      type: Schema.Types.ObjectId,
      ref: 'Policy',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Exclusion title is required'],
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    severity: {
      type: String,
      enum: ['standard', 'major', 'permanent'],
      default: 'standard',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    collection: 'policyExclusions',
    timestamps: true,
  }
);

policyExclusionSchema.index({ policyId: 1, isActive: 1 });

module.exports = mongoose.model('PolicyExclusion', policyExclusionSchema);
