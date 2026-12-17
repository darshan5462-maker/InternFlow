import Internship from '../models/Internship.js';
import Offer from '../models/Offer.js';

/**
 * Automatically close any open internship whose application deadline has passed.
 */
export const closeExpiredInternships = async () => {
  const now = new Date();
  const result = await Internship.updateMany(
    {
      status: 'Open',
      deadline: { $lt: now }
    },
    {
      $set: { status: 'Closed' }
    }
  );
  return result.modifiedCount || 0;
};

/**
 * Automatically mark released offers past their expirationDate as Expired.
 */
export const syncExpiredOffers = async () => {
  const now = new Date();
  const result = await Offer.updateMany(
    {
      status: 'Released',
      expirationDate: { $lt: now }
    },
    {
      $set: { status: 'Expired' }
    }
  );
  return result.modifiedCount || 0;
};
