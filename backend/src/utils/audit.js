const { AuditLog } = require('../models');
const logger = require('./logger');

/**
 * Records an immutable audit trail entry for sensitive/admin actions.
 * Never throws so non-audit primary operations aren't disrupted by log failures.
 */
async function recordAuditLog({
  actor = null,
  action,
  entityType,
  entityId = null,
  changes = null,
  metadata = {},
  req = null,
}) {
  try {
    await AuditLog.create({
      actorId: actor && actor._id ? actor._id : null,
      actorRole: actor && actor.role ? actor.role : 'system',
      actorEmail: actor && actor.email ? actor.email : '',
      action,
      entityType,
      entityId: entityId != null ? String(entityId) : null,
      changes,
      metadata,
      ipAddress: req ? req.ip || '' : '',
      userAgent: req ? String(req.get('user-agent') || '').slice(0, 300) : '',
    });
  } catch (err) {
    logger.error('Failed to persist audit log', { action, entityType, message: err.message });
  }
}

module.exports = { recordAuditLog };
