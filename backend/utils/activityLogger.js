import ActivityLog from "../model/ActivityLog.js";

export const recordActivity = async ({
  req,
  organizationId = null,
  action,
  entityType,
  entityId = null,
  description,
  metadata = null,
}) => {
  try {
    const actorUserId = req?.user?.id || req?.user?._id || null;
    await ActivityLog.create({
      user_id: actorUserId,
      organization_id: organizationId || null,
      action,
      module: entityType || "SYSTEM",
      details: description ?? null,
      ip_address: req?.ip || req?.socket?.remoteAddress || null,
    });
  } catch (error) {
    console.warn("Activity log could not be recorded:", error.message);
  }
};
