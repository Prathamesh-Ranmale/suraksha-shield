const { Policy } = require('../models');
const { storage } = require('../config/storage');
const AppError = require('../utils/AppError');
const { recordAuditLog } = require('../utils/audit');

async function uploadPolicyDocument(policyId, file, meta, actor, req = null) {
  if (!file) {
    throw new AppError('Document file is required.', 400, 'FILE_REQUIRED');
  }
  const policy = await Policy.findById(policyId);
  if (!policy) {
    throw new AppError('Policy not found.', 404, 'POLICY_NOT_FOUND');
  }

  const stored = await storage.save({
    buffer: file.buffer,
    originalName: file.originalname,
    folder: `policies/${policyId}`,
  });

  const existingOfType = policy.documents.filter((d) => d.documentType === meta.documentType);
  const docEntry = {
    title: meta.title,
    documentType: meta.documentType,
    originalName: file.originalname,
    mimeType: file.mimetype,
    sizeBytes: stored.size,
    storageDriver: stored.driver,
    storageKey: stored.storageKey,
    version: existingOfType.length + 1,
    uploadedBy: actor._id,
    uploadedAt: new Date(),
    isActive: true,
  };

  policy.documents.push(docEntry);
  await policy.save();

  const savedDoc = policy.documents[policy.documents.length - 1];
  await recordAuditLog({
    actor,
    action: 'POLICY_DOCUMENT_UPLOADED',
    entityType: 'Policy',
    entityId: policy._id,
    metadata: { documentId: savedDoc._id, title: savedDoc.title, documentType: savedDoc.documentType },
    req,
  });

  return savedDoc;
}

async function listAllDocuments(viewer) {
  const filter = viewer && viewer.role === 'admin' ? {} : { status: 'active' };
  const policies = await Policy.find({ ...filter, 'documents.0': { $exists: true } })
    .select('name provider type status officialUrl documents')
    .lean();

  const docs = [];
  for (const p of policies) {
    for (const d of p.documents || []) {
      if (d.isActive === false && (!viewer || viewer.role !== 'admin')) continue;
      docs.push({
        documentId: d._id,
        policyId: p._id,
        policyName: p.name,
        provider: p.provider,
        category: p.type,
        officialUrl: p.officialUrl || '',
        title: d.title,
        documentType: d.documentType,
        originalName: d.originalName,
        mimeType: d.mimeType,
        sizeBytes: d.sizeBytes,
        version: d.version,
        uploadedAt: d.uploadedAt,
      });
    }
  }
  return docs;
}

async function getDocumentDownload(policyId, docId, viewer) {
  const policy = await Policy.findById(policyId).lean();
  if (!policy) throw new AppError('Policy not found.', 404, 'POLICY_NOT_FOUND');
  if (policy.status !== 'active' && (!viewer || viewer.role !== 'admin')) {
    throw new AppError('Document not available.', 404, 'DOCUMENT_NOT_FOUND');
  }
  const doc = (policy.documents || []).find((d) => String(d._id) === String(docId) && d.isActive !== false);
  if (!doc) throw new AppError('Document not found.', 404, 'DOCUMENT_NOT_FOUND');

  const stream = storage.getReadStream(doc.storageKey);
  return { doc, stream };
}

module.exports = {
  uploadPolicyDocument,
  listAllDocuments,
  getDocumentDownload,
};
