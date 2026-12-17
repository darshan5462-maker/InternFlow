import Notification from '../models/Notification.js';

export const createNotification = async ({
  recipient,
  title,
  message,
  type = 'system',
  relatedEntity = null,
  sentBy = null
}) => {
  if (!recipient) return null;
  return Notification.create({
    recipient,
    title,
    message,
    type,
    relatedEntity: relatedEntity || { model: '', id: undefined },
    sentBy: sentBy || undefined
  });
};

export const createBulkNotifications = async ({
  recipients = [],
  title,
  message,
  type = 'announcement',
  relatedEntity = null,
  sentBy = null
}) => {
  if (!recipients.length) return [];
  const docs = recipients.map((recipient) => ({
    recipient,
    title,
    message,
    type,
    relatedEntity: relatedEntity || { model: '', id: undefined },
    sentBy: sentBy || undefined
  }));
  return Notification.insertMany(docs);
};
