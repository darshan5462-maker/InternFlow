import ActivityLog from '../models/ActivityLog.js';

export const logActivity = async ({
  actor = null,
  action,
  entityType,
  entityId = null,
  summary,
  metadata = {},
  ipAddress = ''
}) => {
  try {
    return await ActivityLog.create({
      actor: actor || undefined,
      action,
      entityType,
      entityId: entityId || undefined,
      summary,
      metadata,
      ipAddress
    });
  } catch (err) {
    // Audit logging should never crash a primary request
    console.error('ActivityLog write error:', err.message);
    return null;
  }
};
