const mongoose = require('mongoose');

const { Schema } = mongoose;

const savedPolicySchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    policyId: {
      type: Schema.Types.ObjectId,
      ref: 'Policy',
      required: true,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    savedPriceSnapshot: {
      premium: { type: Number, default: null },
      coverage: { type: Number, default: null },
      policyVersion: { type: Number, default: 1 },
    },
    lastNotifiedVersion: {
      type: Number,
      default: 1,
    },
  },
  {
    collection: 'savedPolicies',
    timestamps: true,
  }
);

savedPolicySchema.index({ userId: 1, policyId: 1 }, { unique: true });

module.exports = mongoose.model('SavedPolicy', savedPolicySchema);
