const { Enquiry, Policy } = require('../models');
const { storage } = require('../config/storage');
const AppError = require('../utils/AppError');
const { recordAuditLog } = require('../utils/audit');
const { notifyUser } = require('./notificationService');

async function createEnquiry(user, payload, req = null) {
  const policy = await Policy.findById(payload.policyId)
    .populate('providerId', 'website')
    .lean();
  if (!policy || policy.status !== 'active') {
    throw new AppError('Active policy not found.', 404, 'POLICY_NOT_FOUND');
  }

  const enquiry = await Enquiry.create({
    userId: user._id,
    policyId: policy._id,
    providerId: policy.providerId?._id || null,
    status: 'submitted',
    message: payload.message || '',
    contactEmail: payload.contactEmail,
    contactPhone: payload.contactPhone || '',
    followUpConsent: true,
    followUpConsentAt: new Date(),
    officialApplicationUrl: policy.officialUrl || policy.providerId?.website || '',
    statusHistory: [
      {
        status: 'submitted',
        note: 'Enquiry submitted by customer with explicit follow-up consent.',
        updatedBy: user._id,
        updatedAt: new Date(),
      },
    ],
  });

  await notifyUser({
    userId: user._id,
    type: 'enquiry_status_change',
    title: 'Policy Enquiry Submitted',
    message: `Your enquiry for "${policy.name}" has been received. Note: Suraksha Shield is a discovery platform, not the issuing insurer.`,
    relatedEntityType: 'Enquiry',
    relatedEntityId: enquiry._id,
  });

  await recordAuditLog({
    actor: user,
    action: 'ENQUIRY_CREATED',
    entityType: 'Enquiry',
    entityId: enquiry._id,
    metadata: { policyId: policy._id },
    req,
  });

  return enquiry;
}

async function listEnquiries(user, query = {}) {
  const page = query.page || 1;
  const limit = query.limit || 20;
  const filter = user.role === 'admin' ? {} : { userId: user._id };

  const [enquiries, total] = await Promise.all([
    Enquiry.find(filter)
      .populate('policyId', 'name provider type premium coverage officialUrl')
      .populate('userId', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Enquiry.countDocuments(filter),
  ]);

  return {
    enquiries,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

async function uploadEnquiryDocument(enquiryId, file, user) {
  if (!file) throw new AppError('Document file is required.', 400, 'FILE_REQUIRED');
  const enquiry = await Enquiry.findById(enquiryId);
  if (!enquiry) throw new AppError('Enquiry not found.', 404, 'ENQUIRY_NOT_FOUND');
  if (user.role !== 'admin' && String(enquiry.userId) !== String(user._id)) {
    throw new AppError('Access denied.', 403, 'FORBIDDEN');
  }

  const stored = await storage.save({
    buffer: file.buffer,
    originalName: file.originalname,
    folder: `enquiries/${enquiryId}`,
  });

  enquiry.documents.push({
    originalName: file.originalname,
    mimeType: file.mimetype,
    sizeBytes: stored.size,
    storageDriver: stored.driver,
    storageKey: stored.storageKey,
    uploadedAt: new Date(),
  });
  await enquiry.save();
  return enquiry.documents[enquiry.documents.length - 1];
}

async function updateEnquiryStatus(enquiryId, payload, admin, req = null) {
  const enquiry = await Enquiry.findById(enquiryId).populate('policyId', 'name');
  if (!enquiry) throw new AppError('Enquiry not found.', 404, 'ENQUIRY_NOT_FOUND');

  enquiry.status = payload.status;
  if (payload.adminNotes !== undefined) enquiry.adminNotes = payload.adminNotes;
  enquiry.statusHistory.push({
    status: payload.status,
    note: payload.note || `Status changed to ${payload.status}`,
    updatedBy: admin._id,
    updatedAt: new Date(),
  });
  await enquiry.save();

  await notifyUser({
    userId: enquiry.userId,
    type: 'enquiry_status_change',
    title: 'Enquiry Status Updated',
    message: `Your enquiry for "${enquiry.policyId?.name || 'policy'}" is now marked "${payload.status.replace(/_/g, ' ')}".`,
    relatedEntityType: 'Enquiry',
    relatedEntityId: enquiry._id,
  });

  await recordAuditLog({
    actor: admin,
    action: 'ENQUIRY_STATUS_UPDATED',
    entityType: 'Enquiry',
    entityId: enquiry._id,
    changes: { status: payload.status },
    req,
  });

  return enquiry;
}

module.exports = {
  createEnquiry,
  listEnquiries,
  uploadEnquiryDocument,
  updateEnquiryStatus,
};
