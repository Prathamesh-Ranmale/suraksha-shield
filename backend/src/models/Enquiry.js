const mongoose = require('mongoose');
const { ENQUIRY_STATUSES } = require('../config/constants');

const { Schema } = mongoose;

const enquiryDocumentSchema = new Schema(
  {
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true, min: 0 },
    storageDriver: { type: String, default: 'local' },
    storageKey: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const statusHistorySchema = new Schema(
  {
    status: { type: String, enum: ENQUIRY_STATUSES, required: true },
    note: { type: String, default: '' },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const enquirySchema = new Schema(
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
    providerId: {
      type: Schema.Types.ObjectId,
      ref: 'Provider',
      default: null,
    },
    status: {
      type: String,
      enum: ENQUIRY_STATUSES,
      default: 'submitted',
      index: true,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    contactEmail: {
      type: String,
      trim: true,
      lowercase: true,
      required: true,
    },
    contactPhone: {
      type: String,
      trim: true,
      default: '',
    },
    followUpConsent: {
      type: Boolean,
      required: [true, 'Follow-up consent choice is required'],
      default: false,
    },
    followUpConsentAt: {
      type: Date,
      default: null,
    },
    documents: {
      type: [enquiryDocumentSchema],
      default: [],
    },
    adminNotes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    officialApplicationUrl: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    collection: 'enquiries',
    timestamps: true,
  }
);

enquirySchema.index({ userId: 1, createdAt: -1 });
enquirySchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Enquiry', enquirySchema);
