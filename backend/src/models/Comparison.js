const mongoose = require('mongoose');

const { Schema } = mongoose;

const comparisonSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    policyIds: {
      type: [{ type: Schema.Types.ObjectId, ref: 'Policy' }],
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.length >= 2 && arr.length <= 4;
        },
        message: 'A comparison must include between 2 and 4 policies.',
      },
      required: true,
    },
    policySnapshots: {
      type: [Schema.Types.Mixed],
      default: [],
    },
    title: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    collection: 'comparisons',
    timestamps: true,
  }
);

comparisonSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Comparison', comparisonSchema);
