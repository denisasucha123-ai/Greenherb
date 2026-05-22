const AuditLog = require('../models/AuditLog');

async function audit(req, action, entityType, entityId, details = {}) {
  try {
    await AuditLog.create({
      user: req.user?._id,
      action,
      entityType,
      entityId,
      details,
      ipAddress: req.ip
    });
  } catch (error) {
    console.error('Audit log failed:', error.message);
  }
}

module.exports = audit;
